## Kenapa situs .dev selalu pindah ke HTTPS?

Topik ini muncul gara-gara [demo yang ngotot pindah ke HTTPS](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=901s). Salah satu host mau menunjukkan situsnya lewat HTTP biasa sebelum memasang sertifikat. Tidak ada redirect di Nginx dan beberapa flag browser sudah dicoba, tapi alamatnya tetap berubah.

Penyebabnya domain `.dev`. Semua domain itu masuk [daftar HSTS preload](https://www.registry.google/domains/dev/), jadi browser cuma mau membukanya lewat HTTPS. Pasang sertifikat dulu, atau pakai domain lain kalau memang butuh demo HTTP. Let's Encrypt yang disarankan di episode masih gratis dan bisa untuk [wildcard, asal verifikasinya lewat DNS](https://letsencrypt.org/docs/faq/#does-let-s-encrypt-issue-wildcard-certificates).

Alasan tidak kembali ke HTTP juga ada ceritanya. Salah satu host pernah [membuka situsnya sendiri dan melihat iklan yang tidak dia pasang](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=3681s). Koneksinya dicegat, lalu ada JavaScript yang disisipkan ke HTML. [TLS](https://www.rfc-editor.org/rfc/rfc8446.html#section-1) di HTTPS menjaga isi supaya tidak terbaca atau diubah di jalan tanpa ketahuan.

## Dari satu baris GET ke koneksi yang dipakai ulang

HTTP versi awal bisa dicoba lewat Telnet: [sambung ke port 80, ketik satu baris GET](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=1261s), terima HTML, selesai. [Belum ada header atau status code](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Evolution_of_HTTP#http0.9_%E2%80%93_the_one-line_protocol), dan server langsung menutup koneksi.

HTTP/1.0 menambahkan status, header, dan tipe konten. Lalu HTTP/1.1 menjadikan [koneksi yang tetap terbuka](https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3) sebagai bawaan. Di episode ini dibahas lewat [Keep-Alive](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=2481s): browser tidak perlu "salaman" lagi untuk tiap file, dan server yang menentukan berapa lama koneksi menganggur dibiarkan hidup.

Versi ini belum pensiun. Waktu mereka membuka [halaman web pertama di dunia](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=4881s), respons mentahnya menunjukkan `HTTP/1.1 200 OK`.

## Apa bedanya HTTP/1.1, HTTP/2, dan HTTP/3?

- **HTTP/1.1:** respons di satu koneksi [harus datang sesuai urutan request](https://www.rfc-editor.org/rfc/rfc9112.html#section-9.3.2). Browser mengakalinya dengan membuka [sampai enam koneksi per origin](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Evolution_of_HTTP).
- **HTTP/2:** CSS, JavaScript, dan gambar bisa [berjalan bersamaan di satu koneksi TCP](https://www.rfc-editor.org/rfc/rfc9113.html#section-5). Kalau satu paket TCP hilang, semua yang lewat di situ ikut menunggu.
- **HTTP/3:** tetap satu koneksi untuk banyak request, tapi lewat [QUIC di atas UDP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Evolution_of_HTTP#http3_-_http_over_quic). Paket yang hilang cuma menahan file yang datanya ada di paket itu.

Di episode, HTTP/2 juga dipuji karena [server bisa mendorong file sebelum diminta](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=2701s). Saran itu sudah kedaluwarsa. [Chrome mematikan Server Push mulai versi 106](https://developer.chrome.com/blog/removing-push) karena praktiknya lebih merepotkan dari yang dibayangkan. Tim Chrome mengarahkan ke 103 Early Hints, yang memberi petunjuk lalu membiarkan browser memutuskan.

Contoh paling gampang diingat untuk HTTP/3 adalah [naik kereta melewati tower A dan tower B](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=4681s). Request dikirim waktu ponsel dekat tower A, jawabannya datang saat ponsel sudah pindah ke B. QUIC mengenali koneksi lewat ID, jadi koneksinya [bisa bertahan saat alamat IP berubah](https://www.rfc-editor.org/rfc/rfc9000.html#section-9), misalnya waktu kamu pindah dari Wi-Fi ke data seluler.

Ada yang perlu diluruskan dari penjelasan bahwa [HTTP/3 tidak perlu "ACK-ACKan"](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=4730s). UDP memang tidak memastikan data sampai. QUIC yang mengurusnya, lengkap dengan [konfirmasi penerimaan](https://www.rfc-editor.org/rfc/rfc9000.html#section-13.2) dan [pengiriman ulang data yang hilang](https://www.rfc-editor.org/rfc/rfc9000.html#section-13.3). Jadi file kamu tidak datang bolong-bolong.

## Situs kamu sekarang pakai versi yang mana?

Buka tab Network di DevTools, klik kanan nama kolom, lalu tampilkan [Protocol](https://developer.chrome.com/docs/devtools/network/reference#columns). Isinya `http/1.1`, `h2`, atau `h3`. Waktu dicek di episode, [situs pribadi para host ternyata sudah HTTP/3](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=2281s) karena ada di belakang Cloudflare. Salah satunya bahkan mengira situsnya masih HTTP/2.

Kalau yang muncul `h2`, muat ulang dulu. Browser bisa mulai dari HTTP/2, lalu baru tahu ada HTTP/3 dari [header `Alt-Svc` di respons](https://www.rfc-editor.org/rfc/rfc9114.html#section-3.1.1). Alur ini [diperlihatkan juga lewat DevTools](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=4501s).

Kode aplikasi biasanya tidak perlu diubah karena method, header, dan status code tetap sama. Yang diatur server atau CDN. Nginx yang waktu itu disebut masih eksperimental sekarang punya [modul HTTP/3](https://nginx.org/en/docs/http/ngx_http_v3_module.html), tapi dokumentasinya per Desember 2026 tetap memberi label eksperimental.

## Dua kebiasaan yang berlaku di semua versi

Jangan kirim status 200 untuk request yang gagal. Salah satu host [pernah melakukannya dan dimarahi](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=5021s) karena berpengaruh ke SEO. Halaman error dengan status 200 bisa dianggap Google sebagai [soft 404](https://developers.google.com/crawling/docs/troubleshooting/http-status-codes#2xx-success). Pakai [4xx kalau request-nya bermasalah dan 5xx kalau server yang gagal](https://www.rfc-editor.org/rfc/rfc9110.html#section-15).

Lalu cek header `Server`. Saran di episode adalah [jangan membocorkan web server yang dipakai](https://www.youtube.com/watch?v=MZ4dViTkIZ0&t=1921s), atau isi yang aneh sekalian, misalnya mengaku Tomcat padahal WordPress. Standar HTTP juga [tidak menyarankan detail yang berlebihan](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.4) di sana. Sembunyikan nomor versinya, dan tetap pasang pembaruan keamanan.

Mulai dari kolom Protocol tadi. Kalau masih `http/1.1`, cari pilihan HTTP/2 di server atau CDN kamu. Untuk aplikasi yang butuh koneksi dua arah, lanjut ke [Ngobrolin WebSocket](/episodes/aedr75hKoZ0-ngobrolin-websocket-ngobrolin-web/).
