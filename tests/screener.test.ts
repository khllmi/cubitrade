import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ema, evaluateRule, lastStructure, requiredCandles, rsi, sanitizeConfig, type ScreenerCandle } from '../src/lib/services/screener/screenerEngine';
import { futuresSymbolOf, mapFunding, openInterestChange, pickUniverse } from '../src/lib/services/screener/screenerScan';
import { ruleLabel, resultLabel } from '../src/lib/services/screener/screenerLabels';
import { AiError, askForRules, testAi } from '../src/lib/services/screener/screenerAi';
// @ts-ignore - Worker ditulis dalam JavaScript polos
import worker from '../cloudflare/yahoo-proxy/worker.js';

const flat = (closes: number[], volume = 100): ScreenerCandle[] => closes.map((c) => ({ open: c, high: c + 0.5, low: c - 0.5, close: c, volume }));
const coin = { symbol: 'BTCUSDT', price: 100, change24h: 3, volume24h: 250e6 };

test('RSI cocok dengan contoh acuan Wilder', () => {
  // Deret contoh yang umum dipakai untuk RSI 14 (StockCharts): nilai pertama 70,53 lalu 66,32
  const closes = [44.3389, 44.0902, 44.1497, 43.6124, 44.3278, 44.8264, 45.0955, 45.4245, 45.8433, 46.0826, 45.8931, 46.0328, 45.614, 46.282, 46.282, 46.0028];
  assert.ok(Math.abs(rsi(closes.slice(0, 15))! - 70.53) < 0.1);
  assert.ok(Math.abs(rsi(closes)! - 66.32) < 0.1);
  assert.equal(rsi([1, 2, 3]), null);
  assert.equal(rsi(Array(30).fill(5)), 50);
});

test('EMA diawali rata-rata sederhana', () => {
  assert.equal(ema([1, 2, 3], 3), 2);
  assert.equal(ema([1, 2, 3, 6], 3), 4);
  assert.equal(ema([1, 2], 3), null);
});

test('Rasio volume dan breakout tidak memakai candle berjalan sebagai pembanding', () => {
  const c = flat(Array(30).fill(100));
  c[28].volume = 300;
  c[29] = { open: 100, high: 104, low: 100, close: 103, volume: 5 };
  assert.equal(evaluateRule({ metric: 'volumeRatio', op: 'gt', value: 2 }, coin, c).value, 3);
  const breakout = evaluateRule({ metric: 'breakoutHigh', op: 'gt', value: 0, period: 20 }, coin, c);
  assert.ok(breakout.passed && Math.abs(breakout.value! - (103 / 100.5 - 1) * 100) < 1e-9);
});

test('Riwayat yang kurang tidak pernah lolos', () => {
  const r = evaluateRule({ metric: 'emaDistance', op: 'gt', value: -90, period: 200 }, coin, flat(Array(50).fill(100)));
  assert.deepEqual([r.passed, r.value], [false, null]);
});

test('Struktur: BOS naik, lalu CHoCH turun saat arah berbalik', () => {
  const leg = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * (i + 1)) / n);
  const up = [100, ...leg(100, 110, 8), ...leg(110, 104, 8), ...leg(104, 116, 8)];
  const s = lastStructure(flat(up))!;
  assert.deepEqual([s.type, s.direction], ['bos', 'up']);
  const down = lastStructure(flat([...up, ...leg(116, 95, 14)]))!;
  assert.deepEqual([down.type, down.direction], ['choch', 'down']);
  assert.equal(lastStructure(flat(Array(40).fill(100))), null);
});

test('Jumlah candle cukup untuk pemanasan dan tidak melebihi batas Binance', () => {
  assert.equal(requiredCandles([{ metric: 'emaDistance', op: 'gt', value: 0, period: 200 }]), 800);
  assert.equal(requiredCandles([{ metric: 'emaDistance', op: 'gt', value: 0, period: 300 }]), 1000);
  assert.equal(requiredCandles([{ metric: 'rsi', op: 'lt', value: 30 }]), 140);
});

test('Semesta hanya pair USDT aktif tanpa stablecoin, urut nilai transaksi', () => {
  const t = (symbol: string, quoteVolume: string, lastPrice = '2') => ({ symbol, lastPrice, openPrice: '1', quoteVolume });
  const list = pickUniverse([t('AUSDT', '5'), t('USDCUSDT', '99'), t('BTCEUR', '99'), t('BUSDT', '9'), t('MATIUSDT', '0'), t('CUSDT', '7')], 2);
  assert.deepEqual(list.map((c) => c.symbol), ['BUSDT', 'CUSDT']);
  assert.equal(list[0].change24h, 100);
});

test('Aturan dari luar dibersihkan', () => {
  const { timeframe, rules } = sanitizeConfig({
    timeframe: '1d',
    rules: [
      { metric: 'rsi', op: 'lt', value: 900, period: 0 },
      { metric: 'constructor', op: 'lt', value: 1 },
      { metric: 'emaDistance', op: '=', value: 1 },
      { metric: 'change24h', op: 'gt', value: 'abc' },
      { metric: 'structure', event: 'bosUp', value: 5 },
      { metric: 'structure', event: 'x', value: 5 },
      null,
    ],
  });
  assert.equal(timeframe, '1D');
  assert.deepEqual(rules, [{ metric: 'rsi', op: 'lt', value: 100, period: 14 }, { metric: 'structure', event: 'bosUp', value: 5 }]);
  assert.deepEqual(sanitizeConfig(null), { timeframe: '4h', rules: [] });
});

const viaWorker = (env: any): typeof fetch => ((url: string, init: any) => {
  const headers = new Headers(init.headers);
  headers.set('Origin', 'https://khllmi.github.io');
  return worker.fetch(new Request(url, { method: init.method, body: init.body, headers }), env);
}) as any;
const access = { url: 'x.contoh.workers.dev', key: 'rahasia é' };
const reason = (p: Promise<unknown>) => p.then(() => 'ok', (e) => (e as AiError).reason);

test('AI lewat Worker: kata sandi, belum diatur, jatah habis, dan jawaban normal', async () => {
  const AI = { run: async () => ({ response: { timeframe: '4h', rules: [{ metric: 'rsi', op: 'lt', value: 30 }], unsupported: ['funding rate negatif'] } }) };
  const env = { AI, AI_PASSWORD: access.key };
  assert.equal(await testAi(access, viaWorker(env)), 'https://x.contoh.workers.dev');
  assert.equal(await reason(testAi({ ...access, key: 'salah' }, viaWorker(env))), 'password');
  assert.equal(await reason(testAi(access, viaWorker({}))), 'notSetUp');
  assert.equal(await reason(testAi(access, viaWorker({ AI }))), 'notSetUp');
  const out = await askForRules(access, 'rsi 4 jam oversold, funding negatif', '1h', viaWorker(env));
  assert.deepEqual(out, { config: { timeframe: '4h', rules: [{ metric: 'rsi', op: 'lt', value: 30, period: 14 }] }, unsupported: ['funding rate negatif'] });
  const failing = (message: string) => ({ AI: { run: async () => { throw new Error(message); } }, AI_PASSWORD: access.key });
  assert.equal(await reason(askForRules(access, 'x', '1h', viaWorker(failing('4006: you have used up your daily free allocation of 10,000 neurons')))), 'quota');
  assert.equal(await reason(askForRules(access, 'x', '1h', viaWorker(failing("JSON Mode couldn't be met")))), 'failed');
});

test('Worker menolak AI dari situs lain dan permintaan terlalu panjang', async () => {
  const env = { AI: { run: async () => assert.fail('AI tidak boleh dipanggil') }, AI_PASSWORD: 'a' };
  const req = (origin: string, body: string) => new Request('https://x.dev/ai/rules', { method: 'POST', body, headers: { Origin: origin, 'X-Cubitrade-Key': 'a' } });
  assert.equal((await worker.fetch(req('https://jahat.com', '{}'), env)).status, 403);
  assert.equal((await worker.fetch(req('https://khllmi.github.io', 'x'.repeat(9000)), env)).status, 413);
});

test('Data futures: funding dalam persen, kontrak per 1000, dan perubahan OI', () => {
  const funding = mapFunding([
    { symbol: 'BTCUSDT', lastFundingRate: '-0.00012' },
    { symbol: '1000PEPEUSDT', lastFundingRate: '0.0001' },
    { symbol: 'BTCUSDT_260327', lastFundingRate: '' },
  ]);
  assert.equal(funding.size, 2);
  assert.ok(Math.abs(funding.get('BTCUSDT')! + 0.012) < 1e-12);
  assert.equal(futuresSymbolOf('PEPEUSDT', funding), '1000PEPEUSDT');
  assert.equal(futuresSymbolOf('XYZUSDT', funding), null);
  const rows = Array.from({ length: 25 }, (_, i) => ({ sumOpenInterest: String(100 + i) }));
  assert.equal(openInterestChange(rows), 24);
  assert.equal(openInterestChange(rows.slice(0, 5)), undefined);
  const rule = { metric: 'fundingRate', op: 'lt', value: 0 } as const;
  const hit = evaluateRule(rule, { ...coin, futures: { fundingRate: -0.012 } }, []);
  assert.deepEqual([hit.passed, resultLabel('id', hit), ruleLabel('id', rule)], [true, 'Funding -0,012%', 'Funding negatif']);
  assert.equal(evaluateRule(rule, coin, []).passed, false);
});
