# Proxy saham Yahoo

Dibutuhkan hanya oleh versi web dan PWA. Browser tidak boleh mengambil data Yahoo langsung dari situs lain (CORS).

1. Buat akun gratis di [cloudflare.com](https://dash.cloudflare.com/sign-up).
2. Buka **Workers & Pages**, buat Worker baru dari contoh **Hello World**, lalu **Deploy**.
3. Buka **Edit code**, hapus isinya, tempel seluruh isi [`worker.js`](worker.js), lalu **Deploy** lagi.
4. Salin alamat Worker (berakhiran `.workers.dev`) ke cubitrade: **Menu → Data saham**, lalu tekan **Tes dan simpan**.

Bila cubitrade Anda dipasang di alamat lain, ubah `ALLOWED_ORIGINS` di baris atas `worker.js`.

Worker hanya meneruskan data grafik dan pencarian simbol Yahoo. Yahoo Finance bukan API resmi, jadi aksesnya bisa dibatasi sewaktu-waktu.
