import { universalFetch } from '../httpClient';
import { fetchBinanceSpotJsonWithFallback } from '../market/adapters/binanceAdapter';
import {
  evaluateRule,
  isBulkRule,
  needsCandles,
  needsFutures,
  requiredCandles,
  type RuleResult,
  type ScreenerCandle,
  type ScreenerCoin,
  type ScreenerConfig,
} from './screenerEngine';

export const UNIVERSE_SIZE = 100;
const PARALLEL = 8;
const CANDLE_TTL_MS = 60_000;
const INTERVAL = { '15m': '15m', '1h': '1h', '4h': '4h', '1D': '1d', '1W': '1w' } as const;

// Stablecoin dan mata uang fiat tidak punya arti untuk screening
const EXCLUDED = new Set(
  'USDC FDUSD TUSD USDP DAI BUSD USD1 USDE XUSD RLUSD BFUSD USDS PYUSD U EUR AEUR EURI GBP TRY BRL'.split(' ')
);

export interface ScreenerMatch {
  coin: ScreenerCoin;
  results: RuleResult[];
}
export interface ScanOutcome {
  matches: ScreenerMatch[];
  scanned: number;
  failed: number;
}

/** Data futures gagal diambil, padahal syaratnya membutuhkannya. */
export class FuturesDataError extends Error {}

const candleCache = new Map<string, { at: number; candles: ScreenerCandle[] }>();

/** Pair USDT dengan nilai transaksi 24 jam terbesar. */
export function pickUniverse(tickers: any[], size = UNIVERSE_SIZE): ScreenerCoin[] {
  return tickers
    .filter((t) => typeof t?.symbol === 'string' && /^[A-Z0-9]+USDT$/.test(t.symbol) && !EXCLUDED.has(t.symbol.slice(0, -4)))
    .map((t) => {
      const price = Number(t.lastPrice);
      const open = Number(t.openPrice);
      return { symbol: t.symbol, price, change24h: open > 0 ? (price / open - 1) * 100 : 0, volume24h: Number(t.quoteVolume) };
    })
    .filter((c) => c.price > 0 && c.volume24h > 0)
    .sort((a, b) => b.volume24h - a.volume24h)
    .slice(0, size);
}

async function fetchCandles(symbol: string, interval: string, limit: number): Promise<ScreenerCandle[]> {
  const key = `${symbol}|${interval}|${limit}`;
  const cached = candleCache.get(key);
  if (cached && Date.now() - cached.at < CANDLE_TTL_MS) return cached.candles;
  const rows = await fetchBinanceSpotJsonWithFallback<any[]>(`/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`, {
    timeoutMs: 10_000,
    validate: (d) => {
      if (!Array.isArray(d)) throw new Error('Format candle tidak valid');
    },
  });
  const candles = rows.map((r) => ({ open: +r[1], high: +r[2], low: +r[3], close: +r[4], volume: +r[5] }));
  candleCache.set(key, { at: Date.now(), candles });
  return candles;
}

// Data pasar futures Binance bersifat publik: tidak memakai API key dan tidak bisa menyentuh akun
const FUTURES_BASE = 'https://fapi.binance.com';
const futuresCache = new Map<string, { at: number; data: any }>();

async function fetchFutures(path: string): Promise<any> {
  const cached = futuresCache.get(path);
  if (cached && Date.now() - cached.at < CANDLE_TTL_MS) return cached.data;
  const res = await universalFetch(`${FUTURES_BASE}${path}`, { timeoutMs: 10_000 });
  if (!res.ok) throw new Error(`Binance Futures HTTP ${res.status}`);
  const data = await res.json();
  futuresCache.set(path, { at: Date.now(), data });
  return data;
}

/** Funding rate semua kontrak dalam satu permintaan, dalam persen. */
export function mapFunding(rows: any[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const r of rows) {
    const rate = r?.lastFundingRate === '' || r?.lastFundingRate == null ? Number.NaN : Number(r.lastFundingRate);
    if (typeof r?.symbol === 'string' && Number.isFinite(rate)) out.set(r.symbol, rate * 100);
  }
  return out;
}

/** Koin berharga sangat kecil diperdagangkan per 1000 di futures, misalnya PEPEUSDT menjadi 1000PEPEUSDT. */
export function futuresSymbolOf(symbol: string, listed: { has(symbol: string): boolean }): string | null {
  return listed.has(symbol) ? symbol : listed.has(`1000${symbol}`) ? `1000${symbol}` : null;
}

/** Perubahan jumlah kontrak terbuka dari 25 titik per jam. Dihitung dalam koin, jadi tidak terpengaruh harga. */
export function openInterestChange(rows: any[]): number | undefined {
  if (!Array.isArray(rows) || rows.length < 20) return undefined;
  const first = Number(rows[0]?.sumOpenInterest);
  const last = Number(rows.at(-1)?.sumOpenInterest);
  return first > 0 && Number.isFinite(last) ? (last / first - 1) * 100 : undefined;
}

export async function runScreener(
  config: ScreenerConfig,
  options: { signal: AbortSignal; onProgress: (done: number, total: number) => void }
): Promise<ScanOutcome> {
  const { signal, onProgress } = options;
  const tickers = await fetchBinanceSpotJsonWithFallback<any[]>('/api/v3/ticker/24hr?type=MINI', {
    timeoutMs: 15_000,
    validate: (d) => {
      if (!Array.isArray(d)) throw new Error('Format ticker tidak valid');
    },
  });
  signal.throwIfAborted();
  const universe = pickUniverse(tickers);
  const useCandles = needsCandles(config.rules);
  const uses = (metric: string) => config.rules.some((r) => r.metric === metric);
  let funding: Map<string, number> | null = null;
  if (needsFutures(config.rules)) {
    try {
      funding = mapFunding(await fetchFutures('/fapi/v1/premiumIndex'));
    } catch {
      throw new FuturesDataError();
    }
    signal.throwIfAborted();
  }
  const limit = requiredCandles(config.rules);
  const matches: ScreenerMatch[] = [];
  let done = 0;
  let failed = 0;
  let attempted = 0;
  let next = 0;
  onProgress(0, universe.length);

  async function worker() {
    while (next < universe.length) {
      signal.throwIfAborted();
      const coin = universe[next++];
      try {
        const contract = funding && futuresSymbolOf(coin.symbol, funding);
        if (contract) coin.futures = { fundingRate: funding!.get(contract) };
        // Koin yang sudah gugur dari data massal tidak perlu permintaan tambahan
        const isOut = config.rules.some((r) => isBulkRule(r) && !evaluateRule(r, coin, []).passed) || (funding && !contract);
        if (isOut) {
          onProgress(++done, universe.length);
          continue;
        }
        attempted += 1;
        if (contract && uses('openInterest24h')) {
          coin.futures!.openInterest24h = openInterestChange(await fetchFutures(`/futures/data/openInterestHist?symbol=${contract}&period=1h&limit=25`));
        }
        if (contract && uses('longShortRatio')) {
          const rows = await fetchFutures(`/futures/data/globalLongShortAccountRatio?symbol=${contract}&period=1h&limit=1`);
          const ratio = Number(rows?.at?.(-1)?.longShortRatio);
          if (Number.isFinite(ratio)) coin.futures!.longShortRatio = ratio;
        }
        const candles = useCandles ? await fetchCandles(coin.symbol, INTERVAL[config.timeframe], limit) : [];
        const results = config.rules.map((rule) => evaluateRule(rule, coin, candles));
        if (results.every((r) => r.passed)) matches.push({ coin, results });
      } catch {
        failed += 1;
      }
      signal.throwIfAborted();
      onProgress(++done, universe.length);
    }
  }
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  if (candleCache.size > 600) candleCache.clear();
  if (futuresCache.size > 600) futuresCache.clear();
  if (attempted > 0 && failed === attempted) {
    if (uses('openInterest24h') || uses('longShortRatio')) throw new FuturesDataError();
    throw new Error('Semua permintaan candle gagal');
  }
  matches.sort((a, b) => b.coin.volume24h - a.coin.volume24h);
  return { matches, scanned: universe.length - failed, failed };
}
