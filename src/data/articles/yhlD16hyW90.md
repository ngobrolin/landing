## Paketnya sama, cara mengurusnya berbeda

Kata npm sering dipakai untuk dua hal. Di episode ini keduanya [sengaja dipisahkan](https://www.youtube.com/watch?v=yhlD16hyW90&t=1751s): ada npm sebagai program di terminal, dan ada registry npm tempat paketnya disimpan. Yarn dan pnpm punya program sendiri, tapi keduanya juga bisa [mengambil paket publik dari registry npm](https://engineering.fb.com/2016/10/11/web/yarn-a-new-package-manager-for-javascript/).

Jadi library publik yang kamu butuhkan biasanya bisa dipasang lewat ketiganya. Yang berubah adalah cara paket disimpan di disk, format lockfile, perintah sehari-hari, dan aturan keamanan bawaannya. Perintah untuk menjalankan alat sekali pakai saja [sempat bikin mereka kesal](https://www.youtube.com/watch?v=yhlD16hyW90&t=1605s): `npx` di npm, [`pnpx` atau `pnpm dlx`](https://pnpm.io/cli/pnx) di pnpm, dan [`yarn dlx`](https://v4.yarnpkg.com/cli/dlx) di Yarn modern.

Yarn dibuat di Facebook karena mereka merasa npm [terlalu lambat waktu itu](https://www.youtube.com/watch?v=yhlD16hyW90&t=1231s). Paket yang sudah pernah diunduh bisa dipasang lagi dari cache, bahkan saat internet mati. Workspaces-nya juga sempat jadi pembeda besar. Sekarang npm punya [workspaces](https://docs.npmjs.com/cli/v12/using-npm/workspaces/#description) dan cache lokal. Kalau semua paketnya sudah ada di cache, [`--offline`](https://docs.npmjs.com/cli/v12/using-npm/config/#offline) memasangnya tanpa jaringan. Jadi dua fitur itu saja sudah kurang kuat sebagai alasan pindah.

## Kapan pnpm terasa bedanya?

Bayangkan library 1 MB yang dipakai di banyak proyek. Contoh [di episode](https://www.youtube.com/watch?v=yhlD16hyW90&t=1350s) menjelaskan daya tarik pnpm: filenya cukup disimpan sekali, lalu tiap proyek menunjuk ke file yang sama. pnpm melakukannya lewat [hard link atau clone dari satu store](https://pnpm.io/motivation#saving-disk-space). Makin banyak proyek di laptop kamu, makin terasa hematnya.

Ada satu perbedaan lagi yang baru ketahuan saat kode jalan. npm menaikkan dependensi ke folder teratas, sehingga kode kamu bisa mengimpor paket yang tidak pernah ditulis di `package.json`. Secara bawaan, pnpm [hanya menaruh dependensi langsung di sana](https://pnpm.io/motivation#creating-a-non-flat-node_modules-directory). Impor yang selama ini kebetulan jalan bisa gagal setelah pindah, dan perbaikannya adalah mendeklarasikan paket itu.

Salah satu host sudah memakai pnpm untuk pekerjaan sendiri, tapi [tetap memakai npm saat mengajar](https://www.youtube.com/watch?v=yhlD16hyW90&t=1438s). Peserta sudah memasang Node.js, dan menyuruh mereka memasang satu alat lagi cuma bikin repot. Alias dari `npm` ke pnpm juga pernah dicoba, lalu ditinggalkan saat demo karena [orang malah sibuk bertanya kenapa progress-nya beda](https://www.youtube.com/watch?v=yhlD16hyW90&t=3503s).

Ada juga cerita soal [deploy monorepo dengan pnpm dan Turborepo](https://www.youtube.com/watch?v=yhlD16hyW90&t=3554s). Salah satu host ingat harus menambah setelan, terutama kalau ada alat dengan langkah build seperti Prisma, tapi lupa setelan yang mana.

Kalau alat yang kamu pakai memang bermasalah dengan symlink, pnpm menyediakan [`nodeLinker: hoisted`](https://pnpm.io/motivation#creating-a-non-flat-node_modules-directory). Sejak pnpm 11, [tulis setelan itu di `pnpm-workspace.yaml`](https://pnpm.io/migration), bukan di `.npmrc`.

## Seberapa jauh angka kecepatan bisa dipercaya?

Episode ini direkam September 2023, tidak lama setelah Bun 1.0 keluar, jadi Bun ikut dicoba di sebuah plugin WordPress. Dengan cache yang sudah terisi, [`npm install` butuh sekitar 8 detik](https://www.youtube.com/watch?v=yhlD16hyW90&t=2684s), sedangkan [`bun install` selesai hampir seketika](https://www.youtube.com/watch?v=yhlD16hyW90&t=2700s). Yarn [hampir 7 detik](https://www.youtube.com/watch?v=yhlD16hyW90&t=3319s), tapi itu percobaan pertama dan [paketnya masih harus diunduh](https://www.youtube.com/watch?v=yhlD16hyW90&t=3212s). Mereka sendiri bilang perbandingannya tidak setara.

Itu satu proyek, satu laptop, dan versi lama. Sebelum demo pun mereka mengingatkan supaya [benchmark di situs resmi tidak ditelan mentah-mentah](https://www.youtube.com/watch?v=yhlD16hyW90&t=2299s). Coba di repo kamu: hapus `node_modules`, jalankan install dengan cache terisi, lalu ulangi di CI. Selisih beberapa detik lebih berarti kalau pipeline kamu berjalan puluhan kali sehari.

Dua catatan mereka soal Bun sudah berubah. Bun [mendukung Windows sejak versi 1.1](https://bun.com/blog/bun-v1.1), dan sejak 1.2 lockfile bawaannya [berupa teks](https://bun.com/docs/pm/lockfile#text-based-lockfile), bukan biner lagi.

## Paket kecil juga bisa merusak install

Pada 2016, pemilik left-pad mencabut paketnya dari registry setelah [sengketa nama paket lain](https://blog.npmjs.org/post/141577284765/kik-left-pad-and-npm). Paket mungil untuk menambah karakter di sisi kiri teks itu ternyata dibutuhkan ribuan proyek, dan install mereka ikut gagal. npm sekarang [membatasi paket yang boleh dicabut](https://docs.npmjs.com/policies/unpublish/#packages-published-more-than-72-hours-ago).

Risiko yang lebih dekat adalah [salah ketik nama paket](https://www.youtube.com/watch?v=yhlD16hyW90&t=1000s), karena penyerang bisa mendaftarkan nama yang mirip. Saran mereka sederhana: jangan sembarangan `npm install`. Bawaan tiap alat sekarang ikut membantu, dan per Desember 2026 bedanya cukup penting:

- pnpm [memblokir skrip build dependensi](https://pnpm.io/supply-chain-security#block-risky-postinstall-scripts) yang belum diizinkan. Sejak pnpm 11, versi baru juga [ditahan satu hari secara bawaan](https://pnpm.io/blog/releases/11.0).
- Sejak Yarn 4.14, [postinstall dependensi perlu diaktifkan dulu](https://v4.yarnpkg.com/features/security#postinstalls). Yarn juga punya [jeda satu hari yang serupa](https://v4.yarnpkg.com/features/security#age-gate).
- npm 12 [melewati skrip install dependensi yang belum disetujui](https://docs.npmjs.com/cli/v12/commands/npm-install-scripts/#description), tapi [Node.js 26 LTS masih membawa npm 11](https://nodejs.org/en/download/archive/v26.15.1) yang secara bawaan [tetap menjalankannya dengan peringatan](https://docs.npmjs.com/cli/v11/using-npm/config/#strict-allow-scripts). Jeda umur paket perlu kamu isi sendiri lewat [`min-release-age`](https://docs.npmjs.com/cli/v12/using-npm/config/#min-release-age).

## Kapan tim perlu pindah?

Di tempat kerja salah satu host, kesepakatannya adalah [jangan ganti alat cuma untuk coba-coba](https://www.youtube.com/watch?v=yhlD16hyW90&t=3846s). Laptop tiap orang berbeda, cara pasangnya berbeda, dan QA juga harus bisa menjalankannya. Host lain bekerja dengan klien enterprise yang [tim keamanannya melacak versi semua alat](https://www.youtube.com/watch?v=yhlD16hyW90&t=3759s), jadi pindah berarti presentasi dan persetujuan dulu.

Sebutkan dulu masalah yang mau diselesaikan, misalnya disk penuh, CI lambat, atau impor yang tidak dideklarasikan. Kalau pnpm memang menjawabnya, coba di satu repo:

- Jalankan [`pnpm import`](https://pnpm.io/cli/import) untuk membuat `pnpm-lock.yaml` dari lockfile lama. Periksa diff-nya, karena beberapa versi bisa berubah.
- Simpan satu lockfile saja di repo, lalu ganti perintah install di CI dan dokumentasi pada perubahan yang sama.
- Di [`devEngines.packageManager`](https://docs.npmjs.com/cli/v12/configuring-npm/package-json/#devengines), isi `name` dengan `pnpm` dan `onFail` dengan `error`, supaya `npm install` ditolak di repo itu.

Kalau kamu tidak menemukan masalah yang jelas, tetap pakai yang sekarang. Kalau penasaran dengan runtime yang membawa cara sendiri untuk mengurus paket, lanjut ke [Ngobrolin Deno](/episodes/d7L_jRDJb-E-ngobrolin-deno-ngobrolin-web/).
