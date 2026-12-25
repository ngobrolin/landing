## Bisa kerja tanpa sinyal, lalu bawa datanya ke mana?

Pembuka episode berangkat dari [Actual Budget](https://www.youtube.com/watch?v=Ggx5EOiZIwA&t=180s). Aplikasi pengatur uang itu bikin pertanyaannya terasa dekat: kalau kamu sedang di luar jangkauan Wi-Fi, masih bisa lihat anggaran dan catat belanja? Di [Actual Budget](https://actualbudget.org/docs/install/), aplikasi desktop bisa mengurus anggaran dan impor atau ekspor file tanpa server. Versi web dan sinkronisasi antarperangkat punya kebutuhan server sendiri.

Obrolan sempat memakai [contoh kios nomor antrean](https://www.youtube.com/watch?v=Ggx5EOiZIwA&t=613s) untuk menjelaskan kata *local*. Bayangkan satu cabang yang tetap bisa jalan walau koneksi ke pusat putus. Dalam [rumusan Ink & Switch](https://www.inkandswitch.com/essay/local-first/), local-first juga mencakup kerja bareng dan akses lintas perangkat. Lokasi orang yang bekerja bareng bisa berjauhan. Pertanyaannya adalah apakah mereka masih bisa mengakses dan mengolah data dari perangkat masing-masing.

Bagian tentang [pindah aplikasi catatan dengan membawa file Markdown](https://www.youtube.com/watch?v=Ggx5EOiZIwA&t=3503s) menjelaskan kenapa kepemilikan data penting. [Obsidian menyimpan catatan sebagai file Markdown](https://obsidian.md/help/data-storage) yang bisa dibuka dengan editor lain. Kalau kamu bikin aplikasi serupa, coba ekspor satu catatan yang punya judul, tautan, dan lampiran. Buka hasilnya di luar aplikasi dan lihat bagian mana yang masih berguna.

## Tes edit offline sampai browser ditutup

Di demo Zero, mereka [mengaktifkan mode Offline di DevTools](https://www.youtube.com/watch?v=Ggx5EOiZIwA&t=3242s). Tampilan yang sudah terbuka masih bisa dipakai untuk melihat daftar dan mencoba filter, tapi percobaan reload gagal. Itu pengamatan terhadap demo saat rekaman 2025. Buat aplikasi kamu sendiri, uji interaksi di tab yang sudah terbuka dan pembukaan ulang sebagai dua skenario terpisah.

Di web, kamu perlu memikirkan [cara memuat aset aplikasi dari cache](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API) dan cara data tetap tersimpan. [IndexedDB bisa menyimpan dokumen Yjs](https://docs.yjs.dev/getting-started/allowing-offline-editing) di browser, sementara [SQLite lewat WebAssembly punya opsi penyimpanan seperti OPFS](https://sqlite.org/wasm/doc/trunk/persistence.md). Pilih berdasarkan bentuk data dan cara aplikasi mengaksesnya. SQLite memberi kamu SQL di perangkat, sementara sinkronisasi masih perlu dirancang di atas penyimpanan itu.

Coba matikan koneksi, buat catatan, tutup tab, dan buka lagi sebelum menyalakan koneksi. Kalau editnya masih ada, cek sekali lagi setelah koneksi pulih. Browser punya [kuota dan aturan penghapusan data situs](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), jadi sediakan cara membawa data keluar dari browser, terutama kalau pengguna belum pernah menyinkronkannya. Ada pembahasan yang lebih luas di [Ngobrolin Database](/episodes/zX0gDaovb1w-ngobrolin-database-ngobrolin-web/).

## Bedakan mengirim edit dan memutuskan hasilnya

Ketika [penonton ikut mengetik di demo Yjs](https://www.youtube.com/watch?v=Ggx5EOiZIwA&t=2386s), kursor orang lain ikut muncul. Episode membedakan isi dokumen dan [*awareness*](https://docs.yjs.dev/getting-started/adding-awareness). Isi dokumen tetap perlu disimpan, sementara posisi kursor dan status sedang online berguna selama sesi. Kalau seseorang tutup tab, kamu ingin kursornya hilang tanpa ikut menghapus kalimat yang baru ditulisnya.

[CRDT](https://www.inkandswitch.com/essay/local-first/) bisa membantu replika menyepakati hasil gabungan. Pertanyaan berikutnya muncul kalau dua edit sama-sama sah di perangkat masing-masing tetapi aturan produk mengizinkan satu hasil. Bayangkan dua petugas yang offline memilih kursi yang sama untuk pelanggan berbeda. Tim harus menentukan kapan reservasi dianggap final dan apa yang dilihat petugas jika permintaannya ditolak. Untuk draf pribadi yang cuma diedit di satu perangkat, simpan dulu datanya dengan baik sebelum menambah mekanisme gabung edit.

Salah satu host [pernah membuat penyuntingan kolaboratif di WordPress dengan Yjs](https://www.youtube.com/watch?v=Ggx5EOiZIwA&t=2541s). Di implementasinya, ada kalanya sesi kembali ke keadaan awal. Mereka membahas autosave sebagai cadangan agar perubahan yang sudah ditulis bisa dipulihkan. [Di bagian lain](https://www.youtube.com/watch?v=Ggx5EOiZIwA&t=4022s), obrolan kembali ke pengalaman memakai CRDT di production. Perubahan bisa digabung, tapi tim tetap perlu cara memulihkan data saat ada masalah.

Untuk teks yang bisa ditulis bersama, bikin satu pengujian kecil. Buka dokumen yang sama di dua perangkat, putuskan koneksi, lalu sisipkan teks di tempat berbeda. Sambungkan lagi dan cek apakah keduanya membaca hasil yang sama setelah menerima semua [pembaruan dokumen Yjs](https://docs.yjs.dev/api/document-updates). Sesudah itu ulangi dengan dua perubahan yang berebut bagian yang sama, lalu nilai apakah hasilnya masih bisa dimengerti oleh penulis.

[Salah satu host memisahkan sinkronisasi dari penyelesaian konflik](https://www.youtube.com/watch?v=Ggx5EOiZIwA&t=2696s). Yang lain mengira PowerSync dan Electric sudah punya fitur itu, tapi mereka belum yakin. Per Desember 2026, [PowerSync mendokumentasikan antrean unggah dan aturan tulis di backend](https://docs.powersync.com/handling-writes/write-path/concepts). [Electric Sync](https://electric.ax/docs/sync/guides/writes) menyinkronkan data dari Postgres ke aplikasi dan menjelaskan beberapa cara mengirim perubahan ke arah sebaliknya. Waktu memilih, baca apa yang terjadi pada perubahan yang ditolak server. Label *sync engine* saja belum menjawab itu.

Ada juga yang [bertanya soal Realm Sync di kolom chat](https://www.youtube.com/watch?v=Ggx5EOiZIwA&t=3565s). MongoDB sudah [mengakhiri layanan Atlas Device Sync pada 30 September 2025](https://www.mongodb.com/docs/device-sdks-deprecation/). Untuk proyek baru, cek status layanan yang akan kamu pakai serta cara memulihkan salinan lokal kalau layanan sync itu berhenti.

## Tunjukkan status yang bisa dipahami pengguna

Analogi yang paling pas justru datang di penghujung episode, yaitu [email yang menunggu di outbox](https://www.youtube.com/watch?v=Ggx5EOiZIwA&t=4465s). Pengguna bisa selesai menulis saat offline. Mereka tetap perlu tahu apakah pesan baru tersimpan di perangkat, sedang menunggu dikirim, atau sudah diterima server. Kamu bisa memakai pola itu untuk catatan atau formulir yang menyimpan edit lokal dulu.

Untuk menguji alur saat koneksi putus, simpan satu edit, buka ulang aplikasi, lalu ambil salinan datanya. Kalau pengguna perlu melanjutkan dari perangkat lain, tambahkan sync dan uji dua edit yang bertabrakan. Hasil yang perlu kamu lihat adalah apakah pengguna bisa meneruskan pekerjaannya dan mengerti nasib perubahan yang baru mereka buat.
