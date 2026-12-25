## Ukuran input menentukan cara menghitung

Contoh [soal palindrom waktu interview](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=542s) punya pertanyaan lanjutan: setelah solusinya jalan, seberapa banyak kerja tambahannya kalau teks makin panjang? Tentukan dulu apa yang kamu ukur. Untuk palindrom, `n` bisa berarti jumlah karakter yang diperiksa dan kerja yang dihitung bisa berupa jumlah perbandingan.

Di episode, Big O beberapa kali disebut *worst case* dan Omega disebut *best case*. [Big O itu batas atas, Omega batas bawah, dan Theta batas atas sekaligus bawah yang ketat](https://live.ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/c6d8f06c6f11e3342633dec85498f551_MIT6_006S20_r01.pdf#page=3). Kamu bisa menetapkan kasus terburuk dulu, lalu memberi batas atas dan batas bawah untuk kasus yang sama.

Ambil [pencarian linear yang dibahas di episode](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=780s). Kalau yang dicari ada di depan, satu perbandingan cukup. Kalau ada di ujung atau tidak ada sama sekali, pencarian memeriksa semua `n` item. Kasus terburuknya bisa kamu tulis Θ(n), walaupun kasus terbaiknya Θ(1).

Setelah itu mereka [membelah rentang pencarian jadi dua](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=840s). Itu ide [binary search](https://cs50.harvard.edu/x/notes/3/#binary-search): kalau data sudah terurut dan kamu bisa langsung mengakses posisi tengah, tiap langkah mengurangi kandidat kira-kira setengah. Kasus terburuknya O(log n) per pencarian. Kalau datanya belum terurut, masukkan biaya menyiapkannya saat membandingkan strategi. Untuk sekali mencari, mengurutkan dulu bisa jadi kerja tambahan yang tidak perlu.

## Kapan dua loop jadi kuadrat?

Contoh [membandingkan pengguna dari organisasi yang sama](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=1530s) memperlihatkan sumber biaya yang mudah dihitung. Kalau untuk setiap pengguna kamu memeriksa semua pengguna lagi, ada `n × n` perbandingan. Dengan kerja yang tetap per pasangan, pertumbuhannya kuadratik, Θ(n²). Waktu sempat disebut eksponensial di episode, itu istilah yang berbeda: contoh eksponensial adalah 2ⁿ.

Dua loop berurutan yang masing-masing berjalan `n` kali punya `2n` iterasi, jadi pertumbuhannya tetap linear. Bahkan loop bersarang perlu dilihat batasnya. Kalau loop di dalam selalu berjalan lima kali, hasilnya `5n`. [Notasi asimtotik](https://live.ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/c6d8f06c6f11e3342633dec85498f551_MIT6_006S20_r01.pdf#page=3) mengabaikan faktor konstan, tetapi faktor itu masih bisa terasa saat kamu mengukur kode yang jalan.

Ada contoh [mencari harga terendah dan tertinggi di aplikasi travel](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=1800s). Kamu bisa memperbarui dua nilai selama satu putaran membaca daftar. Dua putaran terpisah juga masih linear, selama keduanya hanya membaca daftar sekali. Bedanya kelihatan kalau kamu justru membandingkan setiap harga dengan semua harga lain.

Contoh lain adalah [membaca file besar](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=978s). Menahan seluruh isi file sekaligus membuat memori tumbuh bersama ukuran file. Kalau kamu membaca sambil memproses [chunk dari stream](https://nodejs.org/api/fs.html#fscreatereadstreampath-options) dan tidak menumpuk hasil, kebutuhan buffer bisa dibatasi. Yang perlu dihitung adalah data yang benar-benar ditahan, termasuk hasil yang sengaja dikumpulkan.

## Kenapa indeks membantu, tapi tidak perlu di semua kolom?

Salah satu host bercerita tentang [sekitar 15.000 kunci mobil](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=2880s) dalam armada di satu kota. Pengelolanya membuat seratus laci bernomor 00 sampai 99 dan memakai awalan angka pelat untuk memilih laci. Orang masih perlu mencari di dalam laci. Yang hilang adalah keharusan menengok seluruh lemari tiap kali butuh satu kunci.

Pakai cerita itu untuk mengingat gunanya indeks, tanpa menyamakan laci dengan cara kerja mesin database. [PostgreSQL bisa memakai indeks](https://www.postgresql.org/docs/current/indexes-intro.html) untuk menemukan baris yang cocok tanpa membaca seluruh tabel. Indeks juga perlu ruang dan perawatan saat data berubah, dan planner bisa memilih strategi lain. Tambah indeks untuk query yang benar-benar sering dipakai atau mahal, lalu cek dengan [`EXPLAIN` dan `EXPLAIN ANALYZE`](https://www.postgresql.org/docs/current/using-explain.html). Yang kedua menjalankan query, jadi perhatikan efeknya kalau query menulis data.

## Dua query belum tentu berarti kerja konstan

Untuk [karusel di WordPress](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=3300s), salah satu host bilang dia akan [membuat satu fungsi per karusel](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=4343s). Masalahnya, tiap tab bisa berisi banyak slide, dan tiap slide bisa menunjuk ke post atau kategori. Kalau fungsi render mengambil satu item dari database setiap kali sampai ke sebuah slide, jumlah permintaan ikut tumbuh bersama jumlah slide yang perlu diisi.

Solusi yang diceritakan di [bagian batching](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=3799s) adalah mengumpulkan ID dari seluruh halaman dulu. Dalam contoh mereka, satu query mengambil post dan satu lagi mengambil kategori. Data hasilnya disimpan berdasarkan ID untuk dipakai waktu render. Untuk mencari sekumpulan ID post sekaligus, WordPress punya [parameter `post__in`](https://developer.wordpress.org/reference/classes/wp_query/#post-page-parameters). Lewati query kalau daftar ID kosong, karena daftar kosong tidak menyaring post. Set `posts_per_page` sesuai jumlah ID dan aktifkan `ignore_sticky_posts` agar batas bawaan dan sticky post tidak mengubah hasil yang diharapkan.

Angka dua itu jumlah query untuk pengambilan dua jenis entitas tadi, bukan kompleksitas waktu seluruh halaman. Kalau ID yang diminta bertambah, database masih perlu mencari dan mengembalikan lebih banyak data. Server juga menyimpan hasil sementara dan tetap harus merender setiap slide. Trade-off memorinya [dibahas setelah demo](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=4020s), dan cocok dengan contoh file besar tadi.

Kalau halaman terasa cepat dengan sepuluh data dummy, coba ukuran yang mendekati produksi, seperti [diingatkan di episode](https://www.youtube.com/watch?v=NDQXIdPWaUQ&t=1740s). Hitung jumlah query yang keluar, lalu lihat rencana query yang mahal. Mulai dari loop yang berulang kali menghubungi database dan pindahkan pengambilan data ke depan kalau hasilnya bisa dipakai bersama. Untuk membahas pilihan penyimpanan dan query lebih jauh, lanjut ke [Ngobrolin Database](/episodes/zX0gDaovb1w-ngobrolin-database-ngobrolin-web/).
