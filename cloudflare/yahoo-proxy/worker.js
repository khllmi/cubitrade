// @ts-nocheck
/**
 * Cloudflare Worker untuk cubitrade: data saham Yahoo Finance dan AI untuk Screener.
 *
 * Yahoo tidak mengizinkan situs lain membaca datanya langsung dari browser (CORS).
 * Worker ini hanya meneruskan dua hal: data grafik dan pencarian simbol. Alamat lain ditolak,
 * jadi tidak bisa dipakai sebagai proxy umum.
 *
 * Bagian AI opsional. Ia aktif bila Worker punya:
 * - binding Workers AI bernama AI
 * - secret bernama AI_PASSWORD, supaya orang lain tidak bisa menghabiskan jatah Anda
 */

// Situs yang boleh memakai Worker ini. Ganti bila cubitrade Anda dipasang di alamat lain.
const ALLOWED_ORIGINS = ['https://khllmi.github.io'];

const HOSTS = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];

// Path yang boleh diteruskan, parameter yang dikenali, dan lama simpan sementara (detik)
const ROUTES = [
  {
    path: /^\/v8\/finance\/chart\/[A-Za-z0-9.^=_-]{1,32}$/,
    params: ['interval', 'range', 'includePrePost'],
    cacheSeconds: 15,
  },
  { path: /^\/v1\/finance\/search$/, params: ['q', 'quotesCount', 'newsCount'], cacheSeconds: 3600 },
];

const AI_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast';

const RULES_PROMPT = `You turn a trader's request (Indonesian or English) into crypto screener rules. Reply only with JSON.
timeframe: one of 15m, 1h, 4h, 1D, 1W. "4 jam" = 4h, "harian" = 1D, "mingguan" = 1W. If none is mentioned use the given default.
rules: every rule must hold at once. Metrics:
- rsi: RSI value 0-100, period default 14. "oversold" = rsi lt 30. "overbought" = rsi gt 70.
- emaDistance: percent the price is above (+) or below (-) the EMA of "period". "di atas EMA 200" = gt 0 period 200.
- volumeRatio: last candle volume divided by its average over "period" (default 20). "volume naik 2x" = gt 2.
- breakoutHigh: percent the price is above (+) or below (-) the highest high of the last "period" candles (default 20). "breakout" = gt 0. "dekat high" = gt -2.
- breakdownLow: percent the price is above (+) or below (-) the lowest low of the last "period" candles (default 20). "breakdown" = lt 0.
- change24h: 24 hour price change in percent.
- volume24h: 24 hour traded value in millions of USDT.
- fundingRate: perpetual futures funding rate in percent per funding interval. "funding negatif" = lt 0. 0.01 means 0.01%.
- openInterest24h: futures open interest change over 24 hours in percent. "OI naik 10%" = gt 10.
- longShortRatio: ratio of accounts that are long to accounts that are short. "lebih banyak short" = lt 1.
- structure: market structure event within the last "value" candles (default 5). event: bosUp, bosDown, chochUp, chochDown, anyUp, anyDown.
For structure give event and value. For all others give op (gt or lt) and value.
unsupported: short phrases, in the user's language, for wishes no metric above can express. Never approximate them with another metric.
Do not add rules the user did not ask for.`;

const RULES_SCHEMA = {
  type: 'object',
  properties: {
    timeframe: { type: 'string', enum: ['15m', '1h', '4h', '1D', '1W'] },
    rules: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          metric: {
            type: 'string',
            enum: ['rsi', 'emaDistance', 'volumeRatio', 'breakoutHigh', 'breakdownLow', 'change24h', 'volume24h', 'fundingRate', 'openInterest24h', 'longShortRatio', 'structure'],
          },
          op: { type: 'string', enum: ['gt', 'lt'] },
          value: { type: 'number' },
          period: { type: 'number' },
          event: { type: 'string', enum: ['bosUp', 'bosDown', 'chochUp', 'chochDown', 'anyUp', 'anyDown'] },
        },
        required: ['metric', 'value'],
      },
    },
    unsupported: { type: 'array', items: { type: 'string' } },
  },
  required: ['timeframe', 'rules', 'unsupported'],
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');

    if (url.pathname === '/') return reply('Proxy cubitrade aktif. Salin alamat ini ke Pengaturan cubitrade.', 200, origin);
    if (!origin || !ALLOWED_ORIGINS.includes(origin)) return reply('Situs ini tidak diizinkan', 403, null);
    if (request.method === 'OPTIONS') return reply(null, 204, origin);
    if (url.pathname.startsWith('/ai/')) return handleAi(url.pathname, request, env, origin);
    if (request.method !== 'GET') return reply('Metode tidak didukung', 405, origin);

    let path;
    try {
      path = decodeURIComponent(url.pathname);
    } catch {
      return reply('Alamat tidak valid', 400, origin);
    }
    const route = ROUTES.find((r) => r.path.test(path));
    if (!route) return reply('Alamat tidak didukung', 404, origin);

    const query = new URLSearchParams();
    for (const name of route.params) {
      const value = url.searchParams.get(name);
      if (value !== null) query.set(name, value.slice(0, 64));
    }

    // Bila server pertama membatasi atau gagal, coba server kedua
    let upstream = null;
    for (const host of HOSTS) {
      try {
        upstream = await fetch(`https://${host}${encodeURI(path).replace(/\^/g, '%5E')}?${query}`, {
          headers: {
            Accept: 'application/json',
            'User-Agent':
              'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          },
          cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': route.cacheSeconds, '300-599': 0 } },
        });
      } catch {
        upstream = null;
        continue;
      }
      if (upstream.status !== 429 && upstream.status !== 403 && upstream.status < 500) break;
    }
    if (!upstream) return reply('Yahoo tidak bisa dihubungi', 502, origin);

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        ...corsHeaders(origin),
        'Content-Type': upstream.headers.get('Content-Type') || 'application/json',
        'Cache-Control': 'no-store',
      },
    });
  },
};

async function handleAi(path, request, env, origin) {
  if (!env?.AI || !env.AI_PASSWORD) return reply('AI belum diatur di Worker ini', 501, origin);
  if (request.headers.get('X-Cubitrade-Key') !== encodeURIComponent(env.AI_PASSWORD)) return reply('Kata sandi salah', 401, origin);
  if (path === '/ai/status' && request.method === 'GET') return json({ ok: true }, origin);
  if (request.method !== 'POST') return reply('Metode tidak didukung', 405, origin);

  const raw = await request.text();
  if (raw.length > 8000) return reply('Permintaan terlalu panjang', 413, origin);
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply('Permintaan tidak valid', 400, origin);
  }
  if (!body || typeof body !== 'object') return reply('Permintaan tidak valid', 400, origin);

  try {
    if (path === '/ai/rules') {
      const prompt = String(body.prompt ?? '').slice(0, 500);
      if (!prompt.trim()) return reply('Kalimat kosong', 400, origin);
      const out = await env.AI.run(AI_MODEL, {
        messages: [
          { role: 'system', content: RULES_PROMPT },
          { role: 'user', content: `Default timeframe: ${String(body.timeframe ?? '4h').slice(0, 4)}\nRequest: ${prompt}` },
        ],
        response_format: { type: 'json_schema', json_schema: RULES_SCHEMA },
        max_tokens: 700,
        temperature: 0,
      });
      return json(typeof out.response === 'string' ? JSON.parse(out.response) : out.response, origin);
    }
    if (path === '/ai/summary') {
      const lines = (v, n) => (Array.isArray(v) ? v : []).slice(0, n).map((s) => `- ${String(s).slice(0, 160)}`).join('\n');
      const out = await env.AI.run(AI_MODEL, {
        messages: [
          {
            role: 'system',
            content: `You summarise a crypto screener result in ${body.language === 'en' ? 'English' : 'Indonesian'}, in 2 or 3 short plain sentences without lists or markdown. Say what stands out in the numbers, naming at most three coins. Use only the numbers given. Never recommend buying or selling and never predict prices.`,
          },
          {
            role: 'user',
            content: `Timeframe ${String(body.timeframe).slice(0, 4)}. Rules:\n${lines(body.rules, 6)}\nMatches: ${Number(body.total) || 0}. Top by volume:\n${lines(body.coins, 12)}`,
          },
        ],
        max_tokens: 220,
        temperature: 0.2,
      });
      return json({ text: String(out.response ?? '') }, origin);
    }
  } catch (error) {
    // Jatah gratis harian Workers AI habis dilaporkan sebagai kesalahan 4006 / "neurons"
    const isQuota = /neuron|4006|quota|limit/i.test(String(error?.message ?? error));
    return reply(isQuota ? 'Jatah AI hari ini habis' : 'AI gagal menjawab', isQuota ? 429 : 502, origin);
  }
  return reply('Alamat tidak didukung', 404, origin);
}

function json(data, origin) {
  return new Response(JSON.stringify(data), {
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function corsHeaders(origin) {
  const headers = { Vary: 'Origin' };
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, X-Cubitrade-Key';
  }
  return headers;
}

function reply(body, status, origin) {
  return new Response(body, {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
