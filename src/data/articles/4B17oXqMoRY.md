## Kapan satu frontend mulai menghambat rilis?

Di episode bersama [Irfan Maulana](https://www.youtube.com/watch?v=4B17oXqMoRY&t=97s) dan [Tan Li Hau](https://www.youtube.com/watch?v=4B17oXqMoRY&t=692s), [tim saldo dan tim riwayat transaksi](https://www.youtube.com/watch?v=4B17oXqMoRY&t=1279s) dalam contoh mereka bekerja di halaman yang sama, tapi punya jadwal sendiri. Seberapa sering perbaikan tampilan saldo tertunda karena harus menunggu perubahan tim riwayat? Pertanyaan itu lebih berguna daripada menghitung berapa banyak komponen di repo.

Obrolannya sampai bercanda soal [tim yang mulai berantem setiap mau deploy](https://www.youtube.com/watch?v=4B17oXqMoRY&t=3003s). Tanda konkretnya muncul sesudah lelucon itu: rilis yang tadinya tinggal jalan harus masuk antrean dan menunggu tim lain. [Rilis independen](https://martinfowler.com/articles/micro-frontends.html) masuk akal kalau tiap tim punya bagian produk yang jelas dan bisa mempertahankan kontrak dengan bagian lain.

Coba ambil dua rilis yang terlambat dan lihat apa yang sebenarnya ditunggu. Bila keduanya menunggu tes integrasi yang lambat, perbaiki dulu proses tesnya. Bila tim saldo selalu harus menyertakan kode tim lain meski perubahannya berdiri sendiri, coba ukur berapa lama rilis bisa dipangkas dengan memisahkan satu bagian.

## Pilih batas URL atau batas di dalam halaman

Saat membahas *vertical split*, episode memakai [checkout sebagai contoh alur yang bisa berdiri sendiri](https://www.youtube.com/watch?v=4B17oXqMoRY&t=3789s). Halaman produk dan hasil pencarian bisa tetap di aplikasi lama. Mulai dari keranjang sampai pembayaran, aplikasi checkout menangani satu alur. Di [Next.js Multi-Zones](https://nextjs.org/docs/app/guides/multi-zones), tiap zona melayani sekumpulan path dan bisa di-deploy sendiri. Perpindahan antar zona memuat ulang dokumen, jadi perhatikan seberapa sering pengguna melintasi batas itu.

Untuk menampilkan saldo dan riwayat transaksi sekaligus, kamu bisa mempertimbangkan *horizontal split*, yaitu [menggabungkan beberapa bagian di satu halaman](https://martinfowler.com/articles/micro-frontends.html). Tentukan siapa yang merender halaman induk, bagaimana riwayat tahu pengguna sudah berganti akun, dan apa yang tetap bisa dipakai kalau riwayat gagal dimuat. Kalau keputusan ini belum jelas, pengguna yang pertama kali merasakannya.

Pembahasan [contoh Vercel](https://www.youtube.com/watch?v=4B17oXqMoRY&t=3445s) sempat mencampur pemisahan berdasarkan URL dengan membuat paket header dan footer. Studi kasus [Vercel sendiri](https://vercel.com/blog/how-vercel-adopted-microfrontends) menjelaskan keduanya: aplikasi dipisah lewat Multi-Zones dan kode bersama tetap ada dalam paket di satu monorepo. Paket header bisa dipakai banyak aplikasi. Jika header masuk saat build, perubahan paket itu baru tampil setelah aplikasi yang memakainya di-build dan dirilis lagi, seperti pada [integrasi saat build](https://martinfowler.com/articles/micro-frontends.html#Build-timeIntegration).

## Satu halaman tetap punya satu anggaran performa

Salah satu contoh yang paling kebayang adalah [loop seribu kali dari salah satu bagian halaman](https://www.youtube.com/watch?v=4B17oXqMoRY&t=1552s). Pengguna merasakan halaman tersendat, sementara tim harus mencari bagian mana yang sedang bekerja terlalu lama. Untuk bagian yang menjalankan JavaScript pada *main thread* yang sama, [pekerjaan panjang bisa menunda respons terhadap klik](https://web.dev/articles/optimize-long-tasks). Ukur halaman gabungan dengan data yang realistis. Hasil pengukuran tiap bagian saat dibuka sendirian belum menjawab bagaimana rasanya ketika semua dimuat bersamaan.

Rekam satu interaksi yang sama sebelum dan sesudah migrasi untuk melihat apakah halaman jadi lebih berat. Di [panel Performance Chrome](https://developer.chrome.com/docs/devtools/performance/reference), lihat tugas di main thread dan file yang memicunya, lalu bawa temuannya ke tim pemilik bagian tersebut. Ulangi di perangkat yang mendekati perangkat pengguna.

Waktu ada yang tanya [bagaimana kalau satu tim masih di React 18 dan tim lain sudah ke 19](https://www.youtube.com/watch?v=4B17oXqMoRY&t=2190s), muncul biaya yang gampang terlewat. Saat versi React dibagi, sepakati versi yang lolos pengujian. Tiap bagian juga bisa membawa versinya sendiri, tapi ukur berapa banyak JavaScript yang dimuat. [React 17 memang memperbaiki dukungan untuk upgrade bertahap](https://legacy.reactjs.org/blog/2020/08/10/react-v17-rc.html#gradual-upgrades), termasuk skenario menanam pohon React dengan versi berbeda. Tetap tentukan batas antar bagian dan uji kombinasi versi yang benar-benar dipakai.

## Apa yang diurus Module Federation?

[Module Federation di webpack](https://webpack.js.org/concepts/module-federation/) memungkinkan satu build memuat modul dari build lain saat aplikasi berjalan. Kamu bisa mengatur dependensi yang dibagi, misalnya React. Obrolan menyinggung [risiko memaksa semua tim memakai versi yang sama](https://www.youtube.com/watch?v=4B17oXqMoRY&t=2650s). Konfigurasi versi membantu memilih modul, sementara tim tetap perlu menguji perubahan yang memengaruhi aplikasi lain.

Ada dua klarifikasi per Desember 2026. Module Federation juga didukung [Rspack](https://rspack.rs/guide/features/module-federation), jadi opsinya lebih luas dari webpack. [Dukungan plugin `@module-federation/nextjs-mf` sedang dihentikan](https://github.com/module-federation/core/issues/3153). Pengelolanya memperkirakan plugin [untuk Pages Router](https://module-federation.io/integrations/framework/nextjs/basic-example.html) itu bisa bertahan sampai pertengahan atau akhir 2026. Hindari plugin ini untuk proyek baru. Untuk pemisahan aplikasi berdasarkan path, [Multi-Zones](https://nextjs.org/docs/app/guides/multi-zones) punya jalur tersendiri di dokumentasi Next.js.

## Pisahkan satu alur dulu

Saran di episode adalah [mulai dari satu aplikasi dulu](https://www.youtube.com/watch?v=4B17oXqMoRY&t=2970s). Sebelum memecahnya, mereka menyarankan ada [setidaknya satu engineer yang paham tooling dan infrastruktur rilis](https://www.youtube.com/watch?v=4B17oXqMoRY&t=2869s). Seseorang perlu bisa menelusuri masalah dari build sampai deploy ketika beberapa aplikasi harus bekerja bersama.

Cerita migrasi di episode berawal dari [satu tim yang memindahkan bagian yang sudah ada ke build terpisah](https://www.youtube.com/watch?v=4B17oXqMoRY&t=3854s). Menurut ingatan narasumber, percobaan pertama makan waktu sekitar satu atau dua bulan, sementara perpindahan tim lain berlangsung jauh lebih lama. Jadikan itu gambaran bahwa kamu bisa mencoba satu alur dulu sambil mempertahankan aplikasi lama, seperti [migrasi bertahap dengan feature flag](https://vercel.com/blog/how-vercel-adopted-microfrontends) yang mereka bahas sesudahnya.

Selama rilis masih lancar, rapikan batas modul di frontend yang sekarang. Saat pekerjaan antartim rutin tertahan, pilih satu alur yang jarang bersinggungan dengan halaman lain. Coba rilis perbaikannya sendiri, lalu lihat apakah antrean berkurang dan pengguna masih bisa menyelesaikan alurnya dengan nyaman. Untuk keputusan soal tempat menyimpan kode tiap aplikasi, lanjut ke [Ngobrolin Monorepo](/episodes/j-wZjh62Gaw-ngobrolin-monorepo-ngobrolin-web/).
