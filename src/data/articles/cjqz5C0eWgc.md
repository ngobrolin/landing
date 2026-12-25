## Error yang ketahuan sebelum sampai ke pengguna

Contoh terbaik di episode datang dari [form pendaftaran](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=5354s). Awalnya semua pengguna mendaftar dengan email dan password. Lalu ada fitur baru: daftar lewat SMS. Pengguna jenis ini tidak punya email. Alur login bisa saja sudah disesuaikan, sementara halaman pengaturan masih menganggap semua pengguna punya email.

Ini contoh tambahan dari editor untuk menggambarkan cerita itu:

```ts
type User =
  | { via: "email"; email: string }
  | { via: "sms"; phone: string }

function kontak(user: User) {
  if (user.via === "email") {
    return user.email
  }
  return user.phone
}
```

Kalau pemeriksaan `via` dihapus dan fungsi langsung mengembalikan `user.email`, TypeScript menolak karena pengguna SMS tidak punya field itu. Pola ini disebut [discriminated union](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions). Saat aturan bisnis berubah, compiler ikut menunjukkan bagian kode yang belum menyesuaikan.

[Union type](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=2033s) juga menangkap salah ketik. Di contoh lempar koin, fungsi cuma boleh mengembalikan `heads` atau `tails`. Kurang satu huruf saja langsung merah.

Salah satu host tertarik belajar TypeScript karena [strict mode](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=2151s). Dia sering mengira akan menerima array, ternyata isinya `undefined`, dan baru ketahuan waktu aplikasi jalan. Dengan [`strictNullChecks`](https://www.typescriptlang.org/docs/handbook/2/basic-types.html#strictnullchecks), kamu harus menangani kemungkinan itu dulu. Mulai TypeScript 6.0, [`strict` aktif secara bawaan](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html#simple-default-changes).

## Apa yang tetap bisa lolos?

Di episode TypeScript diibaratkan [komentar di Google Docs](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=725s). Komentarnya membantu saat menulis, lalu hilang waktu dokumen dicetak. [Tipe juga dihapus](https://www.typescriptlang.org/docs/handbook/typescript-from-scratch.html#erased-types) dari JavaScript yang dijalankan.

Karena itu, salah satu host mengingatkan bahwa [data dari luar tetap bisa bikin error](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=781s). API menjanjikan `email`, tapi yang datang objek kosong. Kamu bisa menulis tipe untuk hasilnya, dan TypeScript akan percaya saja.

Obrolan sempat menyebut TypeScript bisa [memvalidasi data dari JSON](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=1509s). Untuk JSON dari luar, nilainya harus diperiksa saat aplikasi jalan. Fungsi `isString` yang [mereka bahas](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=1974s) bisa memakai [`typeof value === "string"`](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#typeof-type-guards) di dalamnya. Untuk memeriksa seluruh objek, pakai skema dari library seperti [Zod](https://zod.dev/).

Contoh [angka 1 ditambah string "1" jadi "11"](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=839s) juga perlu catatan. TypeScript mengizinkan `1 + "1"` karena hasilnya string yang sah. Error baru muncul saat hasil itu dipakai sebagai angka:

```ts
const teks = 1 + "1"
const total: number = 1 + "1"
```

Baris pertama lolos. Baris kedua ditolak karena string tidak bisa masuk ke tipe `number`. Saran di episode tetap berlaku: [konversi dulu](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=887s). Baca [`input.value`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/value) sebagai string, ubah jadi angka, lalu cek hasilnya sebelum dijumlahkan.

## Kapan TypeScript belum perlu?

Untuk [codebase lama yang sudah mapan dan belum memakai TypeScript](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=2996s), salah satu host menyarankan jangan buru-buru. Dorongan untuk mengubah semuanya kadang datang dari developer yang perfeksionis. Waktu tim bisa dipakai untuk pekerjaan lain, dan migrasi masuk daftar prioritas rendah.

Yang lain menawarkan jalan tengah: [fitur atau package baru ditulis dengan TypeScript](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=3064s), sementara kode lama dibiarkan. TypeScript mendukungnya. Dengan [`allowJs`](https://www.typescriptlang.org/docs/handbook/migrating-from-javascript.html#writing-a-configuration-file), file JavaScript dan TypeScript bisa hidup di satu proyek, lalu dipindah satu per satu.

Untuk [prototype atau demo cepat](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=5484s), JavaScript juga tidak masalah. Fungsinya bahkan bisa langsung ditempel ke DevTools. Kalau prototype itu ternyata lanjut jadi produk, putuskan soal TypeScript sebelum kodenya telanjur besar.

Buat proyek baru dengan framework modern, sarannya kebalikan: [pakai saja](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=3041s). Starter-nya biasanya sudah menyiapkan TypeScript. [Next.js](https://nextjs.org/docs/app/getting-started/installation), misalnya, memasukkannya ke pengaturan bawaan.

Ada juga saran yang bukan soal kode. [Jangan sampai berantem](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=3117s) di tim gara-gara TypeScript. Kalau dipaksakan, hasilnya juga kurang bagus.

## JSDoc untuk kode warisan

Salah satu host pernah [mewarisi kode JavaScript dari pihak luar](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=1534s). Tidak ada dokumentasi, tidak ada orang yang bisa ditanya, dan tenggatnya dekat. Dia menulis JSDoc supaya jelas tiap fungsi menerima dan mengembalikan apa. Untuk string dan angka cara ini cukup. Begitu ketemu [array berisi objek bersarang](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=1621s), sintaksnya mulai menyiksa.

JSDoc dianggap sebatas dokumentasi dan autocomplete. Sebenarnya, kamu bisa menambahkan [`// @ts-check`](https://www.typescriptlang.org/docs/handbook/intro-to-js-ts.html#ts-check) di baris pertama file JavaScript. TypeScript akan memeriksa tipe dari JSDoc dan menandai yang salah, tanpa mengubah file jadi `.ts`. Tipe yang rumit bisa ditulis di file TypeScript, lalu [diimpor dari JSDoc](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html#import-types), seperti [disebut di episode](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=1654s).

Kepindahan [Svelte dari TypeScript ke JSDoc](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=2566s) juga sempat ditebak-tebak alasannya. Pembuatnya, Rich Harris, kemudian [menjelaskan](https://news.ycombinator.com/item?id=35892250) bahwa pemeriksaan tipe tetap dipertahankan. Mereka ingin mengubah kode Svelte dan langsung mencobanya tanpa langkah build. SvelteKit sudah lebih dulu dikerjakan dengan cara itu. Pengguna Svelte masih bisa memakai TypeScript seperti biasa.

## Yang sudah berubah sejak 2023

Episode ini tayang Maret 2023. Per Desember 2026, tiga hal ini sudah berbeda:

- Waktu itu [Node.js perlu hasil transpilasi](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=2867s), sementara Deno dan Bun menerima file TypeScript tanpa langkah terpisah. Sekarang [Node.js juga bisa](https://nodejs.org/api/typescript.html#type-stripping), selama kodenya memakai sintaks tipe yang cukup dihapus. Di seri 22, fitur ini aktif secara bawaan sejak v22.18.0. Node.js tidak memeriksa tipenya, jadi tetap jalankan `tsc --noEmit`.
- Keluhan soal [compiler yang lambat](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=1365s) sudah dijawab TypeScript 7. Compiler-nya ditulis ulang dengan Go, dan Microsoft mencatat build penuh [umumnya 8 sampai 12 kali lebih cepat](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/).
- Usulan [menambahkan sintaks tipe ke JavaScript](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=1162s) masih [di Stage 1](https://github.com/tc39/proposal-type-annotations). Browser tetap butuh JavaScript hasil kompilasi.

## Belajarnya mulai dari mana?

Kamu [tidak harus menamatkan JavaScript dulu](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=4903s). Salah satu host pernah mengajar [desainer yang langsung mulai dari TypeScript](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=448s), dan ternyata cukup berhasil. Tetap pelajari promise, callback, dan event loop sambil jalan, karena error saat aplikasi jalan adalah error JavaScript.

Cara yang dianggap [paling manjur](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=3261s) adalah langsung membuat proyek kecil. Awalnya editor bakal penuh garis merah. Baca kode error-nya, misalnya `TS2322`, lalu cari artinya di [katalog error](https://typescript.tv/errors/) yang [mereka buka menjelang akhir](https://www.youtube.com/watch?v=cjqz5C0eWgc&t=5013s). Bereskan satu per satu. Jangan mulai dari aplikasi kantor yang sudah dipakai orang.

Kalau hari ini kamu membuat proyek baru, biarkan `strict` aktif. Kalau proyeknya sudah lama berjalan, pilih satu file yang paling sering bikin error `undefined`, tambahkan `// @ts-check`, dan lihat apa yang ketahuan. Hasilnya lebih meyakinkan buat tim daripada debat soal bahasa.
