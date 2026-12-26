// @ts-nocheck
/**
 * Perantara data saham Yahoo Finance untuk cubitrade (Cloudflare Worker).
 *
 * Yahoo tidak mengizinkan situs lain membaca datanya langsung dari browser (CORS).
 * Worker ini hanya meneruskan dua hal: data grafik dan pencarian simbol. Alamat lain ditolak,
 * jadi tidak bisa dipakai sebagai proxy umum.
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

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');

    if (url.pathname === '/') return reply('Proxy cubitrade aktif. Salin alamat ini ke Pengaturan cubitrade.', 200, origin);
    if (!origin || !ALLOWED_ORIGINS.includes(origin)) return reply('Situs ini tidak diizinkan', 403, null);
    if (request.method === 'OPTIONS') return reply(null, 204, origin);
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

function corsHeaders(origin) {
  const headers = { Vary: 'Origin' };
  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, OPTIONS';
  }
  return headers;
}

function reply(body, status, origin) {
  return new Response(body, {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
