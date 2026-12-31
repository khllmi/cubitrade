/**
 * Mesin screener: menghitung metrik dari candle dan mencocokkannya dengan syarat.
 * Murni perhitungan, tanpa jaringan dan tanpa AI, supaya angkanya bisa diuji.
 */

export type ScreenerTimeframe = '15m' | '1h' | '4h' | '1D' | '1W';
export const SCREENER_TIMEFRAMES: ScreenerTimeframe[] = ['15m', '1h', '4h', '1D', '1W'];

export type FuturesMetric = 'fundingRate' | 'openInterest24h' | 'longShortRatio';
export type NumericMetric = 'rsi' | 'emaDistance' | 'volumeRatio' | 'breakoutHigh' | 'breakdownLow' | 'change24h' | 'volume24h' | FuturesMetric;
export type StructureEvent = 'bosUp' | 'bosDown' | 'chochUp' | 'chochDown' | 'anyUp' | 'anyDown';

export type ScreenerRule =
  | { metric: NumericMetric; op: 'gt' | 'lt'; value: number; period?: number }
  /** Peristiwa struktur terjadi dalam `value` candle terakhir */
  | { metric: 'structure'; event: StructureEvent; value: number };

export interface ScreenerConfig {
  timeframe: ScreenerTimeframe;
  rules: ScreenerRule[];
}

export interface ScreenerCandle {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface ScreenerCoin {
  symbol: string;
  price: number;
  change24h: number;
  /** Nilai transaksi 24 jam dalam USDT */
  volume24h: number;
  /** Data kontrak perpetual. Kosong bila koin tidak punya futures atau datanya tidak diminta. */
  futures?: Partial<Record<FuturesMetric, number>>;
}

/** Periode bawaan dan batas yang masuk akal; dipakai UI dan pembersih jawaban AI. */
export const METRIC_LIMITS: Record<NumericMetric | 'structure', { min: number; max: number; period?: { default: number; min: number; max: number } }> = {
  rsi: { min: 0, max: 100, period: { default: 14, min: 2, max: 50 } },
  emaDistance: { min: -90, max: 500, period: { default: 200, min: 5, max: 300 } },
  volumeRatio: { min: 0, max: 100, period: { default: 20, min: 5, max: 100 } },
  breakoutHigh: { min: -90, max: 200, period: { default: 20, min: 5, max: 200 } },
  breakdownLow: { min: -90, max: 500, period: { default: 20, min: 5, max: 200 } },
  change24h: { min: -100, max: 1000 },
  volume24h: { min: 0, max: 1_000_000 },
  fundingRate: { min: -5, max: 5 },
  openInterest24h: { min: -100, max: 1000 },
  longShortRatio: { min: 0, max: 50 },
  structure: { min: 1, max: 50 },
};
export const STRUCTURE_EVENTS: StructureEvent[] = ['bosUp', 'bosDown', 'chochUp', 'chochDown', 'anyUp', 'anyDown'];
export const MAX_RULES = 6;

/** RSI Wilder, sama dengan RSI bawaan grafik. */
export function rsi(closes: number[], period = 14): number | null {
  if (closes.length <= period) return null;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = closes[i] - closes[i - 1];
    if (d > 0) gain += d;
    else loss -= d;
  }
  gain /= period;
  loss /= period;
  for (let i = period + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1];
    gain = (gain * (period - 1) + Math.max(d, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-d, 0)) / period;
  }
  if (gain === 0 && loss === 0) return 50;
  return loss === 0 ? 100 : 100 - 100 / (1 + gain / loss);
}

export function ema(closes: number[], period: number): number | null {
  if (closes.length < period) return null;
  let value = closes.slice(0, period).reduce((a, b) => a + b, 0) / period;
  const k = 2 / (period + 1);
  for (let i = period; i < closes.length; i++) value += (closes[i] - value) * k;
  return value;
}

/** Peristiwa struktur terakhir dari candle yang sudah tutup. Pivot butuh `wing` candle di tiap sisi. */
export function lastStructure(closed: ScreenerCandle[], wing = 5): { type: 'bos' | 'choch'; direction: 'up' | 'down'; barsAgo: number } | null {
  let high: number | null = null;
  let low: number | null = null;
  let trend: 'up' | 'down' | null = null;
  let last: { type: 'bos' | 'choch'; direction: 'up' | 'down'; index: number } | null = null;
  for (let i = wing * 2; i < closed.length; i++) {
    const p = i - wing;
    let isHigh = true;
    let isLow = true;
    for (let j = p - wing; j <= i; j++) {
      if (j === p) continue;
      if (closed[j].high >= closed[p].high) isHigh = false;
      if (closed[j].low <= closed[p].low) isLow = false;
    }
    if (isHigh) high = closed[p].high;
    if (isLow) low = closed[p].low;
    // Tiap level hanya dihitung sekali saat pertama kali ditembus harga tutup
    if (high !== null && closed[i].close > high) {
      last = { type: trend === 'down' ? 'choch' : 'bos', direction: 'up', index: i };
      trend = 'up';
      high = null;
    } else if (low !== null && closed[i].close < low) {
      last = { type: trend === 'up' ? 'choch' : 'bos', direction: 'down', index: i };
      trend = 'down';
      low = null;
    }
  }
  return last && { type: last.type, direction: last.direction, barsAgo: closed.length - 1 - last.index };
}

export interface RuleResult {
  rule: ScreenerRule;
  passed: boolean;
  /** Nilai terhitung; `null` bila riwayat candle tidak cukup */
  value: number | null;
  structure?: ReturnType<typeof lastStructure>;
}

/** Candle terakhir masih berjalan. Harga memakai nilai terbaru, volume dan struktur hanya candle yang sudah tutup. */
export function evaluateRule(rule: ScreenerRule, coin: ScreenerCoin, candles: ScreenerCandle[]): RuleResult {
  const closed = candles.slice(0, -1);
  if (rule.metric === 'structure') {
    const s = lastStructure(closed);
    const matches =
      s !== null &&
      s.barsAgo < rule.value &&
      (rule.event === 'anyUp' ? s.direction === 'up' : rule.event === 'anyDown' ? s.direction === 'down' : rule.event === `${s.type}${s.direction === 'up' ? 'Up' : 'Down'}`);
    return { rule, passed: matches, value: s ? s.barsAgo : null, structure: s };
  }
  const value = measure(rule.metric, rule.period ?? METRIC_LIMITS[rule.metric].period?.default ?? 0, coin, candles, closed);
  const passed = value !== null && Number.isFinite(value) && (rule.op === 'gt' ? value > rule.value : value < rule.value);
  return { rule, passed, value };
}

function measure(metric: NumericMetric, period: number, coin: ScreenerCoin, candles: ScreenerCandle[], closed: ScreenerCandle[]): number | null {
  const price = candles.at(-1)?.close;
  switch (metric) {
    case 'change24h':
      return coin.change24h;
    case 'volume24h':
      return coin.volume24h / 1e6;
    case 'fundingRate':
    case 'openInterest24h':
    case 'longShortRatio':
      return coin.futures?.[metric] ?? null;
    case 'rsi':
      return rsi(candles.map((c) => c.close), period);
    case 'emaDistance': {
      const e = ema(candles.map((c) => c.close), period);
      return e && price !== undefined ? (price / e - 1) * 100 : null;
    }
    case 'volumeRatio': {
      const latest = closed.at(-1);
      const base = closed.slice(-period - 1, -1);
      if (!latest || base.length < period) return null;
      const average = base.reduce((a, c) => a + c.volume, 0) / period;
      return average > 0 ? latest.volume / average : null;
    }
    case 'breakoutHigh': {
      const window = closed.slice(-period);
      return window.length < period || price === undefined ? null : (price / Math.max(...window.map((c) => c.high)) - 1) * 100;
    }
    case 'breakdownLow': {
      const window = closed.slice(-period);
      return window.length < period || price === undefined ? null : (price / Math.min(...window.map((c) => c.low)) - 1) * 100;
    }
  }
}

/** Metrik yang nilainya sudah ada dari satu permintaan untuk semua koin. */
const BULK_METRICS = new Set<ScreenerRule['metric']>(['change24h', 'volume24h', 'fundingRate']);
const PER_COIN_FUTURES = new Set<ScreenerRule['metric']>(['openInterest24h', 'longShortRatio']);

export const isBulkRule = (r: ScreenerRule) => BULK_METRICS.has(r.metric);
export const needsCandles = (rules: ScreenerRule[]) => rules.some((r) => !BULK_METRICS.has(r.metric) && !PER_COIN_FUTURES.has(r.metric));
export const needsFutures = (rules: ScreenerRule[]) => rules.some((r) => r.metric === 'fundingRate' || PER_COIN_FUTURES.has(r.metric));

/** EMA dan RSI butuh pemanasan supaya angkanya sama dengan grafik. */
export function requiredCandles(rules: ScreenerRule[]): number {
  let need = 120;
  for (const r of rules) {
    if (r.metric === 'structure') {
      need = Math.max(need, 200);
      continue;
    }
    if (!METRIC_LIMITS[r.metric].period) continue;
    const period = r.period ?? METRIC_LIMITS[r.metric].period?.default ?? 0;
    need = Math.max(need, r.metric === 'emaDistance' ? period * 4 : r.metric === 'rsi' ? period * 10 : period + 5);
  }
  return Math.min(1000, need);
}

/** Membersihkan aturan dari sumber luar (AI, penyimpanan). Yang tidak dikenal dibuang, angka dijepit ke batas wajar. */
export function sanitizeConfig(input: unknown, fallback: ScreenerTimeframe = '4h'): ScreenerConfig {
  const raw = (input ?? {}) as { timeframe?: unknown; rules?: unknown };
  const timeframe = SCREENER_TIMEFRAMES.find((t) => t.toLowerCase() === String(raw.timeframe ?? '').toLowerCase()) ?? fallback;
  const rules: ScreenerRule[] = [];
  for (const r of Array.isArray(raw.rules) ? raw.rules : []) {
    if (!r || typeof r !== 'object' || rules.length >= MAX_RULES) continue;
    const limits = Object.hasOwn(METRIC_LIMITS, r.metric) ? METRIC_LIMITS[r.metric as NumericMetric] : null;
    const value = typeof r.value === 'number' ? r.value : Number.NaN;
    if (!limits || !Number.isFinite(value)) continue;
    const clamped = Math.min(limits.max, Math.max(limits.min, value));
    if (r.metric === 'structure') {
      if (STRUCTURE_EVENTS.includes(r.event)) rules.push({ metric: 'structure', event: r.event, value: Math.round(clamped) });
      continue;
    }
    if (r.op !== 'gt' && r.op !== 'lt') continue;
    const rule: ScreenerRule = { metric: r.metric, op: r.op, value: clamped };
    if (limits.period) {
      const p = typeof r.period === 'number' && r.period > 0 ? Math.round(r.period) : limits.period.default;
      rule.period = Math.min(limits.period.max, Math.max(limits.period.min, p));
    }
    rules.push(rule);
  }
  return { timeframe, rules };
}
