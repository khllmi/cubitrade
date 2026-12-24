// Tauri doesn't have a Node.js server to do proper SSR
// so we use adapter-static with a fallback to index.html to put the site in SPA mode
// See: https://svelte.dev/docs/kit/single-page-apps
// See: https://v2.tauri.app/start/frontend/sveltekit/ for more info
import adapter from "@sveltejs/adapter-static";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";

/** @type {import('@sveltejs/kit').Config} */
const config = {
  preprocess: vitePreprocess(),
  kit: {
    // Diisi saat build PWA untuk GitHub Pages (mis. BASE_PATH=/cubitrade); kosong untuk Tauri
    paths: { base: process.env.BASE_PATH || "" },
    // Service worker didaftarkan manual di +layout.svelte agar tidak aktif di shell Tauri
    serviceWorker: { register: false },
    adapter: adapter({
      fallback: "index.html",
    }),
  },
};

export default config;
