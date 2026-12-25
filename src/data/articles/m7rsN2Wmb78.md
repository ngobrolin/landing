## Cek dompet dulu, baru ke ATM

Analogi di episode ini [dompet dan ATM](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=283s). Kalau uangnya ada di dompet, langsung pakai. Kalau kosong, tarik di ATM, simpan di dompet, lalu belanja. Aplikasi melakukan hal yang sama: cek cache, ambil dari database kalau tidak ada, lalu simpan hasilnya. Polanya biasa disebut [lazy loading](https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/Strategies.html#Strategies.LazyLoading).

Tempat menyimpannya tidak harus canggih. Salah satu host pernah membuat [plugin WordPress yang menyimpan hasil query ke file txt](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=1069s). Nama filenya dari hash MD5 query. Waktu itu database ada di server lain, jadi membaca file lokal lebih cepat daripada bolak-balik lewat jaringan.

Yang paling terasa manfaatnya adalah pekerjaan berat yang hasilnya dipakai banyak orang. Contohnya [daftar artikel trending](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=1600s) di situs dengan jutaan artikel. Hitung komentar dan view di proses terpisah, simpan sepuluh hasilnya, lalu halaman tinggal membaca. Data dari Google Analytics juga bisa [diambil sekali lalu disimpan di Redis](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=1746s).

Redis juga disarankan untuk session kalau [web server kamu lebih dari satu](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=1311s). Pengguna yang login di server A tidak tiba-tiba keluar saat request berikutnya masuk ke server B.

## Berapa lama boleh disimpan?

Browser mengikuti header `Cache-Control`, begitu juga CDN kalau tidak kamu beri aturan sendiri. Episode memberi contoh [HTML selama tiga menit di CDN dan file statis setahun](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=808s). Dua umur itu masuk akal karena cara memperbaruinya berbeda:

- **CSS, JavaScript, gambar:** beri [hash atau versi di URL](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching#cache_busting), lalu simpan setahun. Isi berubah, URL ikut berubah.
- **HTML:** URL-nya tetap, jadi pakai `no-cache` supaya [browser mengecek dulu ke server](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching#force_revalidation). Dengan `ETag` atau `Last-Modified`, HTML yang belum berubah tidak perlu dikirim ulang. Kalau CDN boleh menyimpannya tiga menit, pakai `max-age=0, s-maxage=180`. [`s-maxage`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control#s-maxage) hanya berlaku untuk cache bersama.
- **Halaman berisi data pengguna:** pakai [`private`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Caching#private_caches) supaya CDN tidak membagikannya ke orang lain.

Untuk data yang boleh telat sebentar, ada `stale-while-revalidate`. Host mengibaratkannya dengan [roti yang mulai keras](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=3226s): kurang segar, tapi masih aman dimakan. Pengunjung sekarang dapat versi lama, sementara cache mengambil versi baru untuk berikutnya. Dengan [`max-age=1, stale-while-revalidate=59`](https://web.dev/articles/stale-while-revalidate), versi lama boleh dipakai sampai detik ke-60.

## Kenapa pengunjung masih melihat versi lama?

Kamu sudah menghapus cache aplikasi, tapi [reverse proxy, CDN, dan browser masih menyimpan salinannya](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=2607s). Bersihkan dari yang paling dekat dengan data. Kalau CDN dihapus lebih dulu, ia bisa mengambil lagi versi lama dari server.

Browser pengunjung ada di luar kendali kita. Makanya muncul pertanyaan andalan, ["sudah coba di incognito belum?"](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=2703s) Kalau situsmu memakai service worker, kamu bisa [menampilkan tombol muat ulang](https://developer.chrome.com/docs/workbox/handling-service-worker-updates) saat ada versi baru. Tetap ada risiko [pengguna tidak mau mengekliknya](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=2787s), jadi jangan beri umur setahun pada URL yang isinya bisa berubah.

Data yang berubah tiap detik lebih baik dipisah. Di situs olahraga yang pernah dibuat salah satu host, [skor langsung diambil widget kecil lewat WebSocket](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=2902s). Halaman beritanya masih bisa di-cache seperti biasa.

## Saat cache kosong, server bisa tumbang

Contoh hitungannya [enak diikuti](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=3480s). Mengisi satu cache butuh 10 detik, sementara ada 1.000 request per detik. Selama cache masih kosong, sekitar 10.000 request mengerjakan hal yang sama. Kodenya tidak salah, dan di trafik rendah masalahnya tidak kelihatan.

Pilihan yang dibahas mengikuti besar trafik:

- **Rendah:** [biarkan saja](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=3582s). Pola cek lalu isi sudah cukup.
- **Sedang:** izinkan [satu proses memperbarui](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=3606s), yang lain menerima versi lama. Di Nginx, [`proxy_cache_use_stale updating`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_cache_use_stale) memberi versi lama selama pembaruan. Kalau cache masih kosong, [`proxy_cache_lock`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_cache_lock) memberi satu request kesempatan mengisinya. Secara bawaan, request lain bisa diteruskan setelah menunggu 5 detik ([`proxy_cache_lock_timeout`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_cache_lock_timeout)). Nginx juga boleh mengirim satu request tambahan kalau pengisian pertama belum selesai setelah 5 detik ([`proxy_cache_lock_age`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_cache_lock_age)). Kalau pengisian biasanya butuh 10 detik, beri waktu lebih dari 10 detik pada kedua pengaturan supaya pengisian pertama sempat selesai.
- **Tinggi:** perbarui [lewat endpoint internal atau cron](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=3732s) sebelum kedaluwarsa, supaya pengunjung jarang kena cache kosong. Endpoint itu jangan dibuka untuk publik.

Mereka juga punya cerita soal proyek yang [cache-nya tidak boleh dihapus sekaligus](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=3882s). Begitu dikosongkan, server melonjak dan pengunjung mendapat 504, termasuk kalau dilakukan tengah malam di akhir pekan. Sarannya: hapus data yang berubah saja.

## Cache lain yang sering ketemu

[OPcache](https://www.php.net/manual/en/book.opcache.php) menyimpan bytecode PHP di shared memory, jadi file tidak dikompilasi ulang di tiap request. Kalau perubahan kode tidak muncul setelah deploy, cek [`opcache.validate_timestamps`](https://www.php.net/manual/en/opcache.configuration.php#ini.opcache.validate-timestamps). Saat pengaturan itu mati, OPcache harus di-reset atau PHP dimuat ulang.

[`useMemo` di React](https://react.dev/reference/react/useMemo) juga mengingat hasil, tapi hanya antar-render di satu komponen. Contoh pencarian di episode [terdengar seperti hasilnya dipakai pengguna lain](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=2281s). Untuk itu kamu butuh cache di server.

Episode ini direkam saat [lisensi Redis baru berubah](https://www.youtube.com/watch?v=m7rsN2Wmb78&t=1805s). Seperti kata mereka, versi lama tidak ikut berubah: [Redis sampai 7.2 tetap BSD](https://redis.io/legal/licenses/). Mulai 7.4 lisensinya RSALv2 atau SSPLv1, lalu Redis 8 menambahkan pilihan AGPLv3. Kalau mau tetap BSD, ada [Valkey](https://valkey.io/).

Mulai dari satu query atau halaman yang paling sering diminta. Catat berapa lama datanya boleh basi, siapa yang menghapus cache-nya, dan apa yang terjadi kalau cache kosong saat ramai. Untuk memahami request dan header yang dipakai browser, lanjut ke [Ngobrolin HTTP](/episodes/MZ4dViTkIZ0-ngobrolin-http-ngobrolin-web/).
