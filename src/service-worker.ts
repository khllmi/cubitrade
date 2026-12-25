/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />
import { base, build, files, version } from '$service-worker';

// Shell aplikasi disimpan agar terbuka cepat dan tetap bisa dibuka tanpa jaringan.
// Data pasar tidak pernah di-cache di sini supaya harga lama tidak tampil sebagai harga live.
const sw = globalThis as unknown as ServiceWorkerGlobalScope;
const CACHE = `cubitrade-${version}`;
const SHELL = `${base}/`;
const ASSETS = [...build, ...files.filter((f) => !/\/(screenshots|banner)/.test(f)), SHELL];

sw.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => sw.skipWaiting())
  );
});

sw.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => sw.clients.claim())
  );
});

sw.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== sw.location.origin) return;

  if (request.mode === 'navigate') {
    // GitHub Pages memberi max-age 10 menit: lewati cache HTTP agar versi baru langsung terbaca
    event.respondWith(fetch(request.url, { cache: 'no-store' }).catch(async () => (await caches.match(SHELL)) ?? Response.error()));
    return;
  }
  event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request)));
});

sw.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    sw.clients.matchAll({ type: 'window' }).then((open) => (open[0] ? open[0].focus() : sw.clients.openWindow(SHELL)))
  );
});
