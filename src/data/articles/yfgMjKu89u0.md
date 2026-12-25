## Seberapa beda rasanya dipakai sehari-hari?

Yang paling terasa bagi salah satu host adalah [setup-nya](https://www.youtube.com/watch?v=yfgMjKu89u0&t=1190s): hampir tidak ada library tambahan yang perlu dipasang, dan konfigurasinya sedikit. Kalau aplikasi kamu dibangun dengan Vite, alasannya jelas. Vitest [memakai konfigurasi dan plugin yang sama](https://vitest.dev/guide/comparisons#jest) dengan aplikasinya. Dokumentasi Jest sendiri menulis bahwa [Vite tidak didukung karena sistem plugin-nya tidak cocok](https://jestjs.io/docs/getting-started#using-vite), dan [dukungan ESM di Jest masih eksperimental](https://jestjs.io/docs/ecmascript-modules).

Soal kecepatan, dua host sama-sama merasa Vitest lebih ringan. Mereka juga jujur [belum pernah membandingkan kode yang sama di komputer yang sama](https://www.youtube.com/watch?v=yfgMjKu89u0&t=1264s). Angka yang lebih konkret datang dari seorang penonton: setelah memigrasikan ratusan tes, [hasilnya 2 sampai 3 kali lebih cepat](https://www.youtube.com/watch?v=yfgMjKu89u0&t=1452s). Itu satu proyek, jadi ukur di repo kamu sendiri.

Jest masih masuk akal kalau tes yang ada sudah stabil. Untuk React Native, [template bawaannya sudah memakai Jest](https://reactnative.dev/docs/testing-overview#writing-tests) lengkap dengan preset-nya. Pilihan lama lain pun belum mati. Untuk alat CLI yang tidak menyentuh DOM, salah satu host [masih nyaman dengan Mocha dan Istanbul](https://www.youtube.com/watch?v=yfgMjKu89u0&t=1384s).

## Apa yang bisa rusak saat pindah dari Jest?

API-nya memang mirip, tapi jangan berhenti di mengganti nama `jest` jadi `vi`. [Panduan migrasi Vitest](https://vitest.dev/guide/migration/jest) mencatat beberapa perbedaan yang sering kena:

- `describe`, `it`, dan `expect` [tidak tersedia secara global](https://vitest.dev/guide/migration/jest#globals-as-a-default). Impor sendiri atau aktifkan `globals`.
- Mock untuk default export [harus mengembalikan objek dengan `default`](https://vitest.dev/guide/migration/jest#module-mocks).
- `mockReset` [mengembalikan implementasi awal](https://vitest.dev/guide/migration/jest#mock-mockreset), sedangkan di Jest mock-nya jadi fungsi kosong.

Mulai dari satu folder yang punya mock dan snapshot, bukan dari tes paling gampang. Bandingkan jumlah tes yang jalan, hasilnya, dan waktunya di CI. Kalau bedanya kecil dan tim tidak terganggu oleh konfigurasi Jest, belum ada alasan kuat untuk pindah.

## Browser Mode jadi alasan baru

Pemicu episode November 2025 ini adalah [Vitest 4](https://vitest.dev/blog/vitest-4#browser-mode-is-stable), versi yang membuat Browser Mode stabil. Biasanya tes komponen berjalan di Node.js dengan tiruan browser seperti jsdom atau happy-dom. Begitu tes menyentuh Web API, [ada yang tersedia dan ada yang tidak](https://www.youtube.com/watch?v=yfgMjKu89u0&t=4634s). Browser Mode [menjalankan tes di browser sungguhan](https://vitest.dev/guide/browser/why#motivation), jadi `window` dan `document` yang dipakai juga asli.

Waktu dicoba, demonya tidak langsung mulus. Browser harus diunduh dulu, mode headless masih aktif, lalu [jendelanya muncul sebentar dan tertutup lagi](https://www.youtube.com/watch?v=yfgMjKu89u0&t=5476s) karena tidak dijalankan dalam mode watch. Kalau kamu mencobanya, siapkan tiga hal:

- Pakai provider Playwright atau WebdriverIO [untuk CI](https://vitest.dev/guide/browser/#manual-installation). Provider `preview`, yang fungsinya sempat bikin mereka bingung, [menjalankan tes di browser yang terlihat](https://vitest.dev/config/browser/preview#differences-with-other-providers) dan menyimulasikan interaksi. Ia tidak mendukung headless.
- Matikan `headless` dan jalankan mode watch saat ingin melihat komponennya.
- Tetap simpan tes end-to-end. Browser Mode [tidak menggantikan Playwright atau Cypress](https://vitest.dev/guide/browser/why#not-a-drop-in-replacement) untuk alur dari awal sampai akhir.

Sejak episode ini tayang, Vitest sudah masuk [versi 5, yang dirilis September 2026](https://vitest.dev/blog/vitest-5). Salah satu tambahannya adalah [Trace View](https://vitest.dev/blog/vitest-5#trace-view) untuk melihat lagi interaksi dan assertion satu per satu setelah tes selesai. Ini cocok untuk demo tadi, yang [tesnya terlalu cepat untuk dilihat](https://www.youtube.com/watch?v=yfgMjKu89u0&t=5558s). Set [`browser.traceView`](https://vitest.dev/config/browser/traceview) ke `true` supaya tes yang lolos juga direkam.

## Snapshot ada di keduanya, begitu juga masalahnya

Snapshot HTML menyimpan hasil render, lalu gagal kalau hasil berikutnya berbeda. Salah satu host akhirnya [meninggalkan cara ini](https://www.youtube.com/watch?v=yfgMjKu89u0&t=2076s) karena terlalu sering membereskan konflik. Contoh sederhananya: kamu mengubah tombol, rekanmu mengubah input teks, lalu keduanya menyentuh snapshot search bar yang sama. Bahaya lain adalah [refleks menekan `u`](https://www.youtube.com/watch?v=yfgMjKu89u0&t=2048s) untuk memperbarui semuanya, termasuk perubahan yang salah.

Saran penggantinya lebih praktis: [snapshot objek hasil fungsi](https://www.youtube.com/watch?v=yfgMjKu89u0&t=2234s), misalnya data API yang sudah diringkas jadi judul, avatar, dan ringkasan untuk sebuah card. Ukurannya kecil, jadi bisa ditulis [inline di file tes](https://vitest.dev/guide/snapshot#inline-snapshots) dan benar-benar dibaca saat review.

Snapshot biasa membandingkan teks. [Tes visual membandingkan gambar](https://jestjs.io/docs/snapshot-testing#whats-the-difference-between-snapshot-testing-and-visual-regression-testing). Vitest punya [`toMatchScreenshot`](https://vitest.dev/guide/browser/visual-regression-testing#example) di Browser Mode untuk kebutuhan itu. Di Jest kamu perlu paket tambahan seperti [`jest-image-snapshot`](https://github.com/americanexpress/jest-image-snapshot).

## Tes mana yang perlu ditulis dulu?

Memilih runner tidak menjawab pertanyaan ini, dan justru di sini episode paling banyak memberi pegangan. Salah satu host membuat [daftar fitur yang kalau rusak bisnisnya ikut berhenti](https://www.youtube.com/watch?v=yfgMjKu89u0&t=3884s), lalu menyepakatinya dengan klien. Semua yang ada di daftar itu harus dites. Sisanya dikerjakan kalau ada waktu, atau kalau kodenya mau dirombak.

Contoh nyatanya adalah [toko kacamata yang menjual lensa kontak dengan promo beli 3 gratis 1](https://www.youtube.com/watch?v=yfgMjKu89u0&t=2542s). Mata kiri dan kanan bisa dibeli dengan ukuran berbeda, jadi hitungan promonya gampang salah. Logika seperti ini enak dites sebagai fungsi terpisah, tanpa membuka UI dan mengisi keranjang berkali-kali. Untuk bug, [ubah langkah reproduksinya jadi tes](https://www.youtube.com/watch?v=yfgMjKu89u0&t=2898s) supaya masalah yang sama tidak muncul lagi.

Hati-hati dengan syarat coverage 100%. Di sebuah proyek bantuan warga masa lockdown, aturan itu [menahan perubahan yang harus segera tayang](https://www.youtube.com/watch?v=yfgMjKu89u0&t=3096s). Salah satu host sampai mencoba menyatukan baris yang belum dites dengan baris yang sudah dites. Tetap tidak lolos. Seingatnya, aturan itu akhirnya dikesampingkan dulu supaya perubahannya bisa masuk.

Saran mereka, [jangan taruh tes di akhir proyek](https://www.youtube.com/watch?v=yfgMjKu89u0&t=3664s), karena biasanya malah tidak dikerjakan. Sepakati waktunya saat mengerjakan fitur, selagi aturan bisnisnya masih segar. Tulis kasus yang berhasil dan [yang harus gagal](https://www.youtube.com/watch?v=yfgMjKu89u0&t=2478s).

Jadi, untuk proyek baru pakai Vitest dan mulai dari daftar fitur penting tadi. Untuk proyek dengan Jest, tulis dulu tes yang belum ada, lalu pindah kalau percobaan kecilmu menunjukkan untungnya. Setelah itu, lengkapi alur utamanya lewat [Testing dengan Playwright](/episodes/80Cnky1uvyk-testing-dengan-playwright-ngobrolin-web/).
