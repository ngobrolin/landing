## Lihat data pengunjung dulu, baru Lighthouse

Contoh pembuka episode ini adalah [kotak pencarian](https://www.youtube.com/watch?v=y7orEQReOns&t=117s). Kalau huruf yang kamu ketik telat muncul, situsnya terasa lambat. Kalau hurufnya langsung muncul bersama tanda loading, orang lebih sabar, padahal hasil pencariannya datang dalam waktu yang sama. Core Web Vitals mencoba mengukur sisi yang dirasakan pengunjung seperti itu.

Karena itu, saran terbaik di episode muncul menjelang akhir: kalau diminta memeriksa sebuah situs, [jangan buru-buru membuka satu halaman dan menjalankan Lighthouse](https://www.youtube.com/watch?v=y7orEQReOns&t=4392s). Lihat gambaran seluruh situs di Search Console, lalu cek [PageSpeed Insights](https://developers.google.com/speed/docs/insights/v5/about#crux). Bagian atas laporannya berisi data pengguna Chrome sungguhan, kalau kunjungannya cukup banyak. Skor Lighthouse 90 di laptop kamu [belum mewakili perangkat dan jaringan mereka](https://web.dev/articles/lab-and-field-data-differences#why_lab_and_field_data_are_different). Bedanya dibahas lagi di episode [Update Performa Web](/episodes/v28qyGyoMw4-web-performance-update-ngobrolin-web/).

Sebelum mengubah kode, [tanyakan tujuannya](https://www.youtube.com/watch?v=y7orEQReOns&t=4452s). Mau menaikkan penjualan, atau ada satu alur yang terasa lambat? Catat angka awal halaman yang paling penting, lalu bandingkan dengan [tiga kompetitor terdekat](https://www.youtube.com/watch?v=y7orEQReOns&t=4486s) untuk ponsel dan desktop. PageSpeed Insights bisa dipakai untuk situs mereka juga.

Angka yang dinilai adalah [persentil ke-75](https://web.dev/articles/vitals#core-web-vitals): paling tidak 75% kunjungan harus masuk kategori baik. Di episode, CLS satu domain sempat [disebut sebagai rata-rata semua halaman](https://www.youtube.com/watch?v=y7orEQReOns&t=2443s). Untuk data satu situs di PageSpeed Insights, yang dipakai adalah persentil ke-75 dari [gabungan kunjungan pengguna Chrome yang memenuhi syarat](https://developer.chrome.com/docs/crux/methodology#origin-eligibility). Halaman yang ramai jadi lebih berpengaruh. Search Console menilainya per [kelompok URL yang mirip](https://support.google.com/webmasters/answer/9205520).

## LCP: pastikan elemen terbesarnya cepat datang

LCP mencatat waktu tampil konten terbesar yang terlihat di layar, misalnya gambar atau blok teks. Elemen itu [bisa berganti selama halaman dimuat](https://web.dev/articles/lcp#when-is-lcp-reported). Contoh di episode: judul muncul duluan dan dihitung sebagai LCP, lalu [gambar utama yang diberi lazy loading selesai belakangan](https://www.youtube.com/watch?v=y7orEQReOns&t=1243s) dan menggantikannya. Nilainya bisa lewat 3 detik.

Jangan menebak elemennya. Waktu mereka memeriksa sebuah halaman versi ponsel di PageSpeed Insights, tebakan mereka meleset semua. Ternyata [LCP-nya banner persetujuan cookie](https://www.youtube.com/watch?v=y7orEQReOns&t=1781s), dan di desktop elemennya beda lagi. Setelah ketemu:

- Kalau elemennya gambar, [hapus `loading="lazy"` dan beri `fetchpriority="high"`](https://web.dev/articles/optimize-lcp#optimize_the_priority_the_resource_is_given).
- Kalau gambarnya baru ketahuan dari CSS atau JavaScript, [lakukan preload dari HTML](https://web.dev/articles/optimize-lcp#optimize-when-the-resource-is-discovered). HTTP/2 push yang sempat disebut di episode [dimatikan Chrome secara bawaan sejak versi 106](https://developer.chrome.com/blog/removing-push).
- Kalau elemennya teks, percepat font yang dipakainya.
- Kalau semuanya telat, cek [TTFB](https://web.dev/articles/ttfb#good-ttfb-score). Header [`Server-Timing`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Server-Timing) yang [ditunjukkan di episode](https://www.youtube.com/watch?v=y7orEQReOns&t=4178s) bisa mengirim durasi query atau modul tertentu ke DevTools.

## CLS: sediakan tempat sebelum isinya datang

Salah satu host pernah memesan tiket di situs yang [logo pembayarannya tidak diberi ukuran](https://www.youtube.com/watch?v=y7orEQReOns&t=2150s). Begitu logo muncul, tata letaknya bergeser dan tombol reset ikut terpencet. Formulirnya kosong lagi.

Untuk gambar dan video, [tulis `width` dan `height` atau pakai `aspect-ratio`](https://web.dev/articles/optimize-cls#images-without-dimensions). Untuk font, pilih pengganti yang ukurannya mirip supaya [teks tidak mendorong isi di bawahnya](https://web.dev/articles/optimize-cls#web-fonts).

Embed TikTok atau Twitter (sekarang X) lebih susah karena tinggi caption-nya tidak bisa ditebak. Salah satu host menyarankan [mengirim tinggi embed yang benar-benar tampil ke analytics](https://www.youtube.com/watch?v=y7orEQReOns&t=2558s), lalu memakai rata-ratanya untuk menyiapkan ruang. Kalau embed-nya lebih pendek, tersisa ruang kosong. Kalau lebih panjang, geserannya lebih kecil.

Rujukannya adalah [tulisan tim BuzzFeed](https://www.youtube.com/watch?v=y7orEQReOns&t=2793s), yang [mengumpulkan ukuran embed dari pengunjung](https://www.ianfeather.co.uk/improving-core-web-vitals-at-buzzfeed/) untuk menyiapkan tempat sebelum embed dimuat. Kalau belum punya data, mulai dari [`min-height` yang masuk akal](https://web.dev/articles/optimize-cls#reserve-space).

CLS dihitung [selama halaman terbuka](https://www.youtube.com/watch?v=y7orEQReOns&t=2193s), bukan cuma saat dimuat. Yang dipakai adalah [rentetan geseran dengan skor tertinggi](https://web.dev/articles/cls#what-is-cls). Jeda antargeseran dalam satu rentetan kurang dari 1 detik, dan total durasinya paling lama 5 detik. Geseran dalam [500 milidetik setelah klik atau ketikan](https://web.dev/articles/cls#user-initiated_layout_shifts) tidak ikut dihitung.

## INP: FID sudah pensiun

Episode ini tayang Mei 2023, saat FID masih dipakai dan INP baru diumumkan sebagai penggantinya. [INP resmi menggantikan FID pada 12 Maret 2024](https://web.dev/blog/inp-cwv-march-12). Kalau masih ada panduan yang menyuruh kamu mengejar FID, lewati bagian itu.

FID cuma mengukur [jeda sebelum interaksi pertama diproses](https://www.youtube.com/watch?v=y7orEQReOns&t=3263s). INP [mengamati semua klik, tap, dan ketikan](https://web.dev/articles/inp#what-is-inp) sampai browser menggambar frame berikutnya. Angkanya biasanya diambil dari interaksi paling lambat selama kunjungan. Contoh yang gampang dibayangkan: [menu diklik, tidak ada reaksi, lalu diklik lagi](https://www.youtube.com/watch?v=y7orEQReOns&t=3721s). Kedua klik akhirnya diproses, jadi menunya terbuka dan langsung tertutup.

Cari interaksi yang lambat, lalu [pecah pekerjaan panjang di main thread](https://web.dev/articles/optimize-inp#yield_to_the_main_thread_often). Tampilkan reaksi dulu, kerjakan sisanya setelah itu. Hati-hati dengan plugin performa yang [menunda semua JavaScript sampai pengunjung menyentuh halaman](https://www.youtube.com/watch?v=y7orEQReOns&t=3991s). Skor Lighthouse bisa bagus karena tidak ada yang mengklik, sementara [skrip yang baru dimuat bisa menahan klik pertama](https://web.dev/articles/optimize-inp#identify_and_reduce_input_delay).

## Bagaimana tahu perbaikannya berhasil?

Panel Performance Insights yang dipakai saat demo [sudah dihapus sejak Chrome 132](https://developer.chrome.com/docs/devtools/performance-insights). Sekarang buka panel Performance biasa. LCP, CLS, dan INP [langsung terlihat saat kamu memakai halamannya](https://developer.chrome.com/docs/devtools/performance/overview#live-metrics).

Di data lapangan, hasilnya tidak muncul seketika. PageSpeed Insights [diperbarui tiap hari, tapi memakai jendela 28 hari terakhir](https://developers.google.com/speed/docs/insights/v5/about#differences), jadi kunjungan lama masih ikut terhitung. Kalau [tidak sabar menunggu](https://www.youtube.com/watch?v=y7orEQReOns&t=3886s), kumpulkan data sendiri dengan [library `web-vitals`](https://web.dev/articles/vitals#javascript). Kamu juga bisa mengelompokkannya per template atau per varian A/B test.

Untuk meyakinkan klien, ada satu trik dari episode: [buat salinan statis halamannya](https://www.youtube.com/watch?v=y7orEQReOns&t=4562s), optimalkan di sana, lalu tunjukkan bedanya. Ingat bahwa salinan statis menghilangkan kerja server, jadi angkanya adalah gambaran, bukan janji. Kalau masalah utama kamu ada di geseran layout, lanjut ke [Ngobrolin Performa CLS bareng Jessica Cecilia](/episodes/uKWkLVtKb7g-ngobrolin-performa-cls-feat-jessica-cecilia-ngobrolin-web/).
