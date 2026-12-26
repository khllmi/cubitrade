import { isTauriEnvironment } from '../utils/tauriEnv';

// Yahoo Finance tidak mengirim header CORS, jadi versi web melewati Cloudflare Worker milik pengguna
// (cloudflare/yahoo-proxy/worker.js). Versi Tauri memanggil Yahoo langsung lewat Rust.

const YAHOO_HOSTS = new Set(['query1.finance.yahoo.com', 'query2.finance.yahoo.com']);

let proxyOrigin = '';

/** Mengubah tempelan pengguna menjadi origin https. `null` bila bukan alamat yang valid. */
export function normalizeProxyUrl(input: string | undefined | null): string | null {
  const raw = (input ?? '').trim();
  if (!raw) return '';
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`);
    if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function setYahooProxyUrl(input: string | undefined | null): void {
  proxyOrigin = normalizeProxyUrl(input) ?? '';
}

/** Mengalihkan alamat Yahoo ke proxy. Alamat lain dan mode tanpa proxy dikembalikan apa adanya. */
export function resolveYahooProxy(url: string, origin = proxyOrigin): string {
  if (!origin || !url.includes('finance.yahoo.com')) return url;
  try {
    const parsed = new URL(url);
    return YAHOO_HOSTS.has(parsed.hostname) ? `${origin}${parsed.pathname}${parsed.search}` : url;
  } catch {
    return url;
  }
}

/** Yahoo hanya bisa dipakai di native, atau di web setelah proxy diisi. */
export function needsYahooProxy(): boolean {
  return !isTauriEnvironment();
}

export type YahooProxyTest =
  | { ok: true; origin: string; symbol: string; price: number; currency: string }
  | { ok: false; reason: 'invalid' | 'unreachable' | 'notWorker' | 'yahooBlocked' };

/** Mengambil satu harga saham lewat proxy sebelum alamatnya disimpan. */
export async function testYahooProxy(input: string, fetcher: typeof fetch = fetch): Promise<YahooProxyTest> {
  const origin = normalizeProxyUrl(input);
  if (!origin) return { ok: false, reason: 'invalid' };
  try {
    const res = await fetcher(`${origin}/v8/finance/chart/BBCA.JK?interval=1d&range=5d`, {
      signal: AbortSignal.timeout(12000),
    });
    if (res.status === 429 || res.status === 403 || res.status === 401 || res.status >= 500) {
      return { ok: false, reason: 'yahooBlocked' };
    }
    const meta = (await res.json().catch(() => null))?.chart?.result?.[0]?.meta;
    if (typeof meta?.regularMarketPrice !== 'number') return { ok: false, reason: 'notWorker' };
    return { ok: true, origin, symbol: 'BBCA', price: meta.regularMarketPrice, currency: meta.currency ?? 'IDR' };
  } catch {
    // Situs yang tidak diizinkan Worker juga berakhir di sini karena responsnya tanpa header CORS
    return { ok: false, reason: 'unreachable' };
  }
}
