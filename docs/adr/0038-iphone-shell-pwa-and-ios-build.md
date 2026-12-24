# 0038. Shell iPhone, PWA, dan Build iOS (cubitrade)

## Status
Diterima, 25 Desember 2026. Mewujudkan sebagian ADR-0030.

## Keputusan
1. **Satu basis kode, dua shell.** `mobileViewport` memilih shell sentuh pada layar sempit (maks. 700px) atau lanskap pendek dengan input sentuh. iPad dan desktop tetap memakai shell lama. Header, Right Dock Rail, dan Status Bar diganti `MobileChartBar` dan `MobileTabBar`. Panel dock tampil sebagai halaman penuh, kecuali Objek dan Data candle yang berupa sheet setengah layar.
2. **Dua jalur distribusi.** PWA di GitHub Pages (`BASE_PATH`) tidak butuh akun Apple. IPA tanpa tanda tangan dibuat dengan `tauri ios build --no-sign`.
3. **Service worker hanya menyimpan shell aplikasi.** Respons harga tidak pernah di-cache agar harga lama tidak tampil sebagai harga live. Service worker tidak didaftarkan di shell Tauri.
4. **Dependensi desktop diisolasi** dengan `cfg(desktop)`: `single-instance`, `updater`, dan `rfd`.

## Perilaku khusus iOS
- Safari mengirim header `User-Agent` kustom dan memicu preflight CORS, jadi header itu hanya dipasang di Node.js.
- `beforeunload` tidak dijamin terpanggil, jadi workspace disimpan pada `visibilitychange`.
- `new Notification()` tidak didukung PWA iOS, jadi notifikasi dikirim lewat service worker.
- Ekspor gambar dan CSV memakai Share Sheet.

## Batasan
- PWA tidak bisa mengambil Yahoo Finance karena CORS. IPA memakai HTTP native sehingga tidak terpengaruh.
- Alert hanya diperiksa selama aplikasi terbuka.
