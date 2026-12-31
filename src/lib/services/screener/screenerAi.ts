import { normalizeProxyUrl } from '../yahooProxy';
import { sanitizeConfig, type ScreenerConfig, type ScreenerTimeframe } from './screenerEngine';

export interface AiAccess {
  url: string;
  key: string;
}
export type AiErrorReason = 'invalid' | 'unreachable' | 'password' | 'notSetUp' | 'quota' | 'failed';
export class AiError extends Error {
  constructor(public reason: AiErrorReason) {
    super(reason);
  }
}

async function call(access: AiAccess, path: string, body?: unknown, fetcher: typeof fetch = fetch): Promise<any> {
  const origin = normalizeProxyUrl(access.url);
  if (!origin) throw new AiError('invalid');
  let res: Response;
  try {
    res = await fetcher(`${origin}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { 'X-Cubitrade-Key': encodeURIComponent(access.key), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    throw new AiError('unreachable');
  }
  if (res.status === 401) throw new AiError('password');
  // Worker versi lama membalas 404/405 karena belum mengenal alamat /ai
  if (res.status === 404 || res.status === 405 || res.status === 501) throw new AiError('notSetUp');
  if (res.status === 429) throw new AiError('quota');
  const data = res.ok ? await res.json().catch(() => null) : null;
  if (!data) throw new AiError('failed');
  return data;
}

export async function testAi(access: AiAccess, fetcher?: typeof fetch): Promise<string> {
  await call(access, '/ai/status', undefined, fetcher);
  return normalizeProxyUrl(access.url)!;
}

/** Kalimat biasa menjadi aturan. Jawaban AI selalu dibersihkan sebelum dipakai. */
export async function askForRules(
  access: AiAccess,
  prompt: string,
  current: ScreenerTimeframe,
  fetcher?: typeof fetch
): Promise<{ config: ScreenerConfig; unsupported: string[] }> {
  const data = await call(access, '/ai/rules', { prompt, timeframe: current }, fetcher);
  const unsupported = (Array.isArray(data.unsupported) ? data.unsupported : [])
    .filter((s: unknown): s is string => typeof s === 'string' && s.trim() !== '')
    .map((s: string) => s.slice(0, 80))
    .slice(0, 4);
  return { config: sanitizeConfig(data, current), unsupported };
}

export async function askForSummary(
  access: AiAccess,
  input: { language: 'id' | 'en'; timeframe: string; rules: string[]; coins: string[]; total: number },
  fetcher?: typeof fetch
): Promise<string> {
  const data = await call(access, '/ai/summary', input, fetcher);
  if (typeof data.text !== 'string' || !data.text.trim()) throw new AiError('failed');
  return data.text.trim().slice(0, 900);
}
