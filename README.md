<p align="center"><img src="static/logo.png" alt="cubitrade" width="120"></p>

# cubitrade

Terminal charting untuk iPhone: grafik WebGL2, Pine Script v6, watchlist multi-bursa, alert, dan Trade Plan. Tanpa akun dan tanpa langganan.

> **Based on trawangan (https://github.com/KaleksananBarqi/trawangan), Created by Kaleksanan Barqi Aji Massani**
>
> cubitrade adalah karya turunan dari trawangan di bawah Apache License 2.0. Lihat berkas [`NOTICE`](NOTICE) untuk atribusi lengkap, termasuk LuxAlgo Vela dan PineTS. Dokumentasi fitur asli ada di [`README.trawangan.md`](README.trawangan.md), [`README.id.md`](README.id.md), dan [`README.jv.md`](README.jv.md).

<p align="center">
  <img src="docs/assets/iphone/chart.png" alt="Grafik" width="24%">
  <img src="docs/assets/iphone/watchlist.png" alt="Watchlist" width="24%">
  <img src="docs/assets/iphone/gambar.png" alt="Alat gambar" width="24%">
  <img src="docs/assets/iphone/menu.png" alt="Daftar alat gambar" width="24%">
</p>

<p align="center"><sub>Harga pada gambar adalah data contoh.</sub></p>

## Instalasi (iPhone)

### Cara mudah: PWA

1. Buka **https://khllmi.github.io/cubitrade/** di Safari.
2. Ketuk tombol **Bagikan**, lalu pilih **Tambah ke Layar Utama**.
3. Buka cubitrade dari ikon di layar utama.

Pembaruan berikutnya terpasang otomatis saat aplikasi dibuka lagi.

### Aplikasi native: IPA

1. Unduh berkas `.ipa` dari halaman [Releases](https://github.com/khllmi/cubitrade/releases), atau dari hasil workflow **IPA iPhone** di tab [Actions](https://github.com/khllmi/cubitrade/actions).
2. Pasang dengan AltStore atau Sideloadly memakai Apple ID Anda. Berkas ini tidak ditandatangani Apple Developer ID, jadi tidak bisa dipasang langsung.
3. Dengan Apple ID gratis, aplikasi perlu dipasang ulang setiap 7 hari.

### Perbedaan PWA dan IPA

| | PWA | IPA |
| :--- | :---: | :---: |
| Grafik, indikator, alat gambar, Trade Plan, Pine Script | Ya | Ya |
| Kripto dari bursa yang mengizinkan akses browser | Ya | Ya |
| Saham IDX, emas, dan indeks AS (Yahoo Finance) | Ya, lewat [Cloudflare Worker](cloudflare/yahoo-proxy/README.md) sendiri | Ya |
| Rembug (AI chat) dan koneksi broker | Tidak | Ya |
| Penyimpanan | Browser di iPhone | SQLite di iPhone |

Alert harga diperiksa selama aplikasi terbuka. iOS membekukan aplikasi yang berada di latar belakang.

## Cara pakai

- **Geser satu jari** untuk melihat harga sebelumnya, **cubit dua jari** untuk memperbesar grafik.
- **Ketuk sekali grafik** untuk melihat harga di titik itu dan jarak persennya dari harga sekarang. Ketuk lagi untuk menghapusnya.
- **Ketuk dua kali grafik** untuk layar penuh. Ketuk dua kali lagi, atau tekan ikon kotak di kanan atas, untuk kembali.
- **Watchlist:** ketuk tab untuk berganti daftar, ikon info untuk detail simbol, dan tombol tiga titik untuk mengatur urutan.
- **Gulir nama simbol atau timeframe** di bilah bawah untuk berpindah cepat. Ketuk untuk membuka daftar lengkap.
- **Ikon pensil** membuka semua alat gambar. Alat yang diberi bintang tampil di bilah mengambang.
- **Ikon grafik garis** membuka katalog indikator.
- **Ikon tiga titik** berisi gaya grafik, alert, Bar Replay, dan tombol berbagi gambar.
- **Tab Menu** berisi kalender ekonomi, Pine Script, tema, dan pengaturan.

## Pengembangan

```bash
npm ci
npm run dev                      # versi web di http://127.0.0.1:1420
npm test                         # jalankan suite tes
npm run tauri -- ios init        # sekali saja, perlu macOS + Xcode
npm run tauri -- ios dev         # jalankan di simulator atau iPhone
```

- **PWA** dipublikasikan ke GitHub Pages setiap kali ada push ke `main`.
- **IPA** dibuat oleh GitHub Actions saat tag `ios-v*` di-push, atau dijalankan manual dari tab Actions.

## Kredit, Atribusi Engine, Pustaka & Aset Open-Source

`trawangan` (dan karena itu juga cubitrade) dibangun di atas ekosistem perangkat lunak bebas, kurator aset visual terbuka, penyedia huruf sumber terbuka, dan umpan data publik berikut ini. Aturan tata kelola atribusi proyek ini didokumentasikan pada [ADR-0033](docs/adr/0033-upstream-engine-and-asset-attribution-governance.md):

### 1. Engine Inti, Scripting & Runtime Native
| Komponen / Paket | Pembuat / Pengelola | Lisensi | Peran di `trawangan` |
| :--- | :--- | :---: | :--- |
| **[Vela](https://velacharts.dev)** (`@luxalgo/vela`) | **LuxAlgo** ([GitHub](https://github.com/luxalgo/vela)) | `Apache-2.0 + NOTICE` | Engine kanvas charting WebGL2 120 FPS, workspace multi-chart, alat gambar teknikal, dan overlay native |
| **[PineTS](https://github.com/LuxAlgo/PineTS)** (`pinets`, `@luxalgo/vela-pinets`) | **LuxAlgo** ([Vela-PineTS](https://github.com/LuxAlgo/Vela-pinets)) | `AGPL-3.0-only` | Transpiler AST dan runtime Pine Script v6 yang berjalan terisolasi di dalam Web Worker lokal |
| **[Acorn](https://github.com/acornjs/acorn)** & **[Astring](https://github.com/davidbonnet/astring)** | Marijn Haverbeke, Ingvar Stepanyan, David Bonnet | `MIT` | Parser AST JavaScript, walker, dan generator kode pendukung transpiler PineTS |
| **[Tauri v2](https://v2.tauri.app/)** & Official Plugins | The Tauri Programme (Commons Conservancy) | `Apache-2.0 / MIT` | Host aplikasi desktop native lintas OS ultra-ringan (~45 MB RAM) tanpa overhead Electron |
| **[Rust Core](https://www.rust-lang.org/)** & Crates (`tokio`, `reqwest`, `serde`, `sha2`, `chrono`, `rfd`) | The Rust Project Developers & Crate Authors | `MIT / Apache-2.0` | Runtime asinkron, komunikasi HTTP/WebSocket langsung, penandatanganan HMAC/SHA256, dialog file OS |
| **[SQLite](https://sqlite.org/)** & **[Rusqlite](https://github.com/rusqlite/rusqlite)** | D. Richard Hipp & Rusqlite Developers | `Public Domain / MIT` | Database lokal 100% offline untuk cache candle historis, workspace, dan Trade Plan Vault |
| **[Svelte 5](https://svelte.dev/)**, **[SvelteKit](https://svelte.dev/docs/kit)** & **[Vite](https://vite.dev/)** | Rich Harris, Evan You & Contributors | `MIT` | Compiler antarmuka reaktif zero-VDOM berbasis Runes dan toolchain build modern |
| **[CodeMirror 6](https://codemirror.net/)** | Marijn Haverbeke & Contributors | `MIT` | Editor kode modular untuk Side-by-Side Pine Script v6 IDE |

### 2. Aset Visual, Ikonografi, Logo Multi-Aset & Tipografi
| Aset / Pustaka | Pembuat / Kurator | Lisensi | Cakupan di `trawangan` |
| :--- | :--- | :---: | :--- |
| **[Lucide Icons](https://lucide.dev/)** (`@lucide/svelte`) | Lucide Contributors (fork Feather Icons) | `ISC / MIT` | Ikonografi antarmuka terminal, toolbar gambar, dock kanan, dan modal pengaturan |
| **[Web3Icons](https://github.com/0xa3k5/web3icons)** (`@0xa3k5/web3icons`) | 0xa3k5 & Contributors | `MIT` | Koleksi ikon SVG token & aset kripto utama (`static/icons/coins/` + CDN) |
| **[Cryptocurrency Icons](https://github.com/spothq/cryptocurrency-icons)** | SpotHQ & Contributors | `MIT / CC0-1.0` | Set ikon SVG kripto cadangan lapis kedua |
| **[Circle Flags](https://github.com/HatScripts/circle-flags)** | HatScripts & Contributors | `MIT` | Ikon bendera negara & mata uang fiat bulat (`static/icons/flags/`, `IDR`/`USD`/`EUR`) |
| **[Global Stock Logos](https://github.com/MrChartist/global-stock-logos)** | MrChartist | `Open Curated (Fair Use)` | Logo vektor SVG perusahaan saham global & AS (`static/icons/stocks/`) |
| **[Ticker Logos](https://github.com/davidepalazzo/ticker-logos)**, **[NVSTly Icons](https://github.com/nvstly/icons)**, **[ShaadyEmad Ticker Logos](https://github.com/ShaadyEmad/ticker-logos)** & **Favicon Emiten IDX (`IDX_COMPANY_DOMAINS`)** | Davide Palazzo, NVSTly, Shaady Emad & Emiten IDX | `MIT / Open Curated / Fair Use` | Logo cadangan saham AS, ETF, token kripto, dan favicon domain resmi emiten IDX |
| **[Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans)** | Gumpita Rahayu / Tokotype | `OFL-1.1` | Font geometris untuk wordmark lowercase `trawangan` dan antarmuka UI |
| **[JetBrains Mono](https://www.jetbrains.com/lp/mono/)** | JetBrains s.r.o. (Philipp Nurullin & Konstantin Bulenkov) | `OFL-1.1` | Font monospasi tabular untuk sumbu harga, R-multiple, telemetri, dan kode Pine Script |
| **Aset Orisinal `trawangan`** | Kaleksanan Barqi Aji Massani | `Apache-2.0` | Ikon komoditas (`GOLD`, `SILVER`, `OIL`, `NATGAS`, `COPPER`), ikon makro (`TOTAL`..`USDT.D`), logo monogram, 37 preset tema, dan audio Web Audio API |

### 3. Sumber Data Pasar, Makro & Kalender Publik
- **Bursa Kripto (Direct REST/WebSocket):** Binance, Indodax, Bitunix, Hyperliquid, dan Coinbase Exchange.
- **Kalibrasi Indeks Makro Lokal (`Crypto Macro Index`):** [CoinGecko Public API](https://www.coingecko.com/) dan [DefiLlama Stablecoins API](https://defillama.com/).
- **Saham IDX, Komoditas COMEX & Indeks AS:** Yahoo Finance (`DELAYED 15M`).
- **Forex & Logam Mulia Spot:** Feed data historis publik [Dukascopy](https://www.dukascopy.com) (tanpa API key).
- **Kalender Makroekonomi Mingguan:** Fair Economy / ForexFactory Public Calendar Feed.

> [!NOTE]
> **Sanggahan Merek Dagang (Nominative Fair Use):** Seluruh nama bursa, ticker saham, logo token kripto, dan logo emiten perusahaan (termasuk IDX dan AS) tetap merupakan hak cipta dan merek dagang pemilik masing-masing, dan hanya ditampilkan untuk identifikasi instrumen analisis teknikal.

---

## Dokumen Arsitektur

Keputusan arsitektur (ADR) warisan trawangan ada di [`docs/adr/`](docs/adr/), misalnya [ADR-0007](docs/adr/0007-unified-object-tree-and-browser-deep-link-bridge.md) dan [ADR-0033](docs/adr/0033-upstream-engine-and-asset-attribution-governance.md). Adaptasi iPhone dijelaskan di [ADR-0030](docs/adr/0030-tauri-v2-mobile-readiness-and-adaptive-touch-shell.md) dan [ADR-0038](docs/adr/0038-iphone-shell-pwa-and-ios-build.md).

## Lisensi

Apache License 2.0 dengan NOTICE atribusi wajib. Lihat [`LICENSE`](LICENSE) dan [`NOTICE`](NOTICE).
