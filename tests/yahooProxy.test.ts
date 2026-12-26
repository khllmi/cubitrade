import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeProxyUrl, resolveYahooProxy, testYahooProxy } from '../src/lib/services/yahooProxy';
import { resolveSymbolProvider } from '../src/lib/services/market';
// @ts-ignore - Worker ditulis dalam JavaScript polos supaya bisa ditempel di dashboard Cloudflare
import worker from '../cloudflare/yahoo-proxy/worker.js';

const ORIGIN = 'https://khllmi.github.io';
const PROXY = 'https://cubitrade.contoh.workers.dev';
const call = (path: string, init: RequestInit = { headers: { Origin: ORIGIN } }) => worker.fetch(new Request(PROXY + path, init));

async function withUpstream(handler: (url: string) => Response, run: (calls: string[]) => Promise<void>) {
  const original = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = (async (url: any) => (calls.push(String(url)), handler(String(url)))) as typeof fetch;
  try {
    await run(calls);
  } finally {
    globalThis.fetch = original;
  }
}

test('Alamat proxy dirapikan menjadi origin https', () => {
  assert.equal(normalizeProxyUrl(' cubitrade.contoh.workers.dev/ '), PROXY);
  assert.equal(normalizeProxyUrl(`${PROXY}/v8/x?y=1`), PROXY);
  assert.equal(normalizeProxyUrl(''), '');
  for (const bad of ['http://a.workers.dev', 'javascript:alert(1)', 'halo', 'https://u:p@a.dev']) {
    assert.equal(normalizeProxyUrl(bad), null, bad);
  }
});

test('Hanya alamat Yahoo yang dialihkan ke proxy', () => {
  const yahoo = 'https://query1.finance.yahoo.com/v8/finance/chart/BBCA.JK?interval=1d&range=5d';
  assert.equal(resolveYahooProxy(yahoo, PROXY), `${PROXY}/v8/finance/chart/BBCA.JK?interval=1d&range=5d`);
  assert.equal(resolveYahooProxy(yahoo, ''), yahoo);
  for (const other of ['https://api.binance.com/api/v3/ping', 'https://jahat.com/?u=query1.finance.yahoo.com']) {
    assert.equal(resolveYahooProxy(other, PROXY), other);
  }
});

test('Worker meneruskan grafik dan pencarian, termasuk simbol dengan ^ dan =', async () => {
  await withUpstream(
    () => new Response('{}', { headers: { 'Content-Type': 'application/json' } }),
    async (calls) => {
      for (const path of ['/v8/finance/chart/%5EJKSE?interval=1d&range=5d&jahat=1', '/v8/finance/chart/GC%3DF?interval=1d', '/v1/finance/search?q=bank%20bca']) {
        const res = await call(path);
        assert.equal(res.status, 200, path);
        assert.equal(res.headers.get('Access-Control-Allow-Origin'), ORIGIN);
      }
      assert.deepEqual(calls, [
        'https://query1.finance.yahoo.com/v8/finance/chart/%5EJKSE?interval=1d&range=5d',
        'https://query1.finance.yahoo.com/v8/finance/chart/GC=F?interval=1d',
        'https://query1.finance.yahoo.com/v1/finance/search?q=bank+bca',
      ]);
    }
  );
});

test('Worker menolak situs lain, alamat lain, dan metode lain tanpa menghubungi Yahoo', async () => {
  await withUpstream(
    () => new Response('{}'),
    async (calls) => {
      const chart = '/v8/finance/chart/BBCA.JK';
      assert.equal((await call(chart, { headers: { Origin: 'https://jahat.com' } })).status, 403);
      assert.equal((await call(chart, {})).status, 403);
      assert.equal((await call(chart, { method: 'POST', headers: { Origin: ORIGIN } })).status, 405);
      for (const path of ['/v7/finance/quote', '/v8/finance/chart/..%2F..%2Fx', '/v8/finance/chart/a@b.com', '/%E0%A4%A']) {
        assert.ok((await call(path)).status >= 400, path);
      }
      assert.equal(calls.length, 0);
    }
  );
});

test('Worker mencoba server kedua saat server pertama membatasi', async () => {
  await withUpstream(
    (url) => (url.includes('query1') ? new Response('', { status: 429 }) : new Response('{"ok":1}')),
    async (calls) => {
      const res = await call('/v8/finance/chart/BBCA.JK');
      assert.equal(res.status, 200);
      assert.equal(calls.length, 2);
    }
  );
});

test('Tes koneksi membedakan penyebab gagal', async () => {
  const reply = (body: string, status = 200) => (async () => new Response(body, { status })) as unknown as typeof fetch;
  const good = await testYahooProxy(PROXY, reply('{"chart":{"result":[{"meta":{"regularMarketPrice":9000,"currency":"IDR"}}]}}'));
  assert.deepEqual(good, { ok: true, origin: PROXY, symbol: 'BBCA', price: 9000, currency: 'IDR' });
  assert.deepEqual(await testYahooProxy('halo', reply('')), { ok: false, reason: 'invalid' });
  assert.deepEqual(await testYahooProxy(PROXY, reply('Hello World!')), { ok: false, reason: 'notWorker' });
  assert.deepEqual(await testYahooProxy(PROXY, reply('', 429)), { ok: false, reason: 'yahooBlocked' });
  const down = (async () => { throw new TypeError('Failed to fetch'); }) as unknown as typeof fetch;
  assert.deepEqual(await testYahooProxy(PROXY, down), { ok: false, reason: 'unreachable' });
});

test('Kripto di watchlist tidak diminta ke Yahoo saat grafik saham terbuka', () => {
  assert.equal(resolveSymbolProvider('BTCUSDT', 'yahoo').providerId, 'binance');
  assert.equal(resolveSymbolProvider('SOLUSDT.P', 'yahoo').providerId, 'binance');
  assert.equal(resolveSymbolProvider('BBCA.JK', 'yahoo').providerId, 'yahoo');
  assert.equal(resolveSymbolProvider('AAPL', 'yahoo').providerId, 'yahoo');
});
