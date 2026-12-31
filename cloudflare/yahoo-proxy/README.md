# Cloudflare Worker untuk cubitrade

Satu Worker untuk dua hal: data saham Yahoo dan AI di Screener. Keduanya opsional.

## Data saham Yahoo

Dibutuhkan hanya oleh versi web dan PWA. Browser tidak boleh mengambil data Yahoo langsung dari situs lain (CORS).

1. Buat akun gratis di [cloudflare.com](https://dash.cloudflare.com/sign-up).
2. Buka **Workers & Pages**, buat Worker baru dari contoh **Hello World**, lalu **Deploy**.
3. Buka **Edit code**, hapus isinya, tempel seluruh isi [`worker.js`](worker.js), lalu **Deploy** lagi.
4. Salin alamat Worker (berakhiran `.workers.dev`) ke cubitrade: **Menu → Data saham**, lalu tekan **Tes dan simpan**.

Bila cubitrade Anda dipasang di alamat lain, ubah `ALLOWED_ORIGINS` di baris atas `worker.js`.

Worker hanya meneruskan data grafik dan pencarian simbol Yahoo. Yahoo Finance bukan API resmi, jadi aksesnya bisa dibatasi sewaktu-waktu.

## AI untuk Screener

Memakai [Workers AI](https://developers.cloudflare.com/workers-ai/platform/pricing/) dengan jatah gratis harian. AI hanya mengubah kalimat menjadi syarat dan meringkas hasil. Semua angka dihitung cubitrade.

1. Pastikan Worker memakai isi terbaru [`worker.js`](worker.js), lalu **Deploy**.
2. Di **Settings → Bindings**, tambahkan **Workers AI** dengan nama variabel `AI`.
3. Di **Settings → Variables and Secrets**, tambahkan **Secret** bernama `AI_PASSWORD`. Isi dengan kata sandi baru yang tidak dipakai di tempat lain.
4. Di cubitrade, buka **Screener**, tekan ikon pengaturan di kanan atas, isi alamat Worker dan kata sandi tadi, lalu **Tes dan simpan**.

Kata sandi mencegah orang lain menghabiskan jatah AI Anda. Ia tersimpan di perangkat Anda dan di Worker.
