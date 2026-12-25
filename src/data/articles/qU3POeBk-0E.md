## Kenapa timer nol tetap jalan belakangan?

Mulainya dari cerita yang agak nyesek. Di episode ini ada yang pernah melihat [hasil JavaScript keluar dalam urutan yang diharapkan saat dites, lalu berubah saat ditunjukkan ke klien](https://www.youtube.com/watch?v=qU3POeBk-0E&t=155s). Demo kecilnya menghilangkan faktor jaringan dulu. Tiga log sinkron keluar berurutan, tapi begitu [log kedua masuk ke timer dengan delay nol](https://www.youtube.com/watch?v=qU3POeBk-0E&t=748s), urutannya tetap satu, tiga, dua.

Saat kamu memanggil [`setTimeout`](https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#timers), browser mendaftarkan timer dan pemanggilannya langsung selesai. Ketika timer siap, browser menjadwalkan callback sebagai task. Angka nol meminta jeda nol, sementara kapan task itu bisa jalan masih bergantung pada kerjaan lain di event loop. Timer bersarang juga bisa kena batas minimum empat milidetik.

Masih ada satu antrean yang belum kelihatan di demo tadi. Handler `.then()` dari Promise yang sudah terpenuhi masuk ke antrean microtask. Browser melakukan [microtask checkpoint](https://html.spec.whatwg.org/multipage/webappapis.html#perform-a-microtask-checkpoint) setelah task selesai, sebelum mengambil task timer berikutnya. Jadi cek dulu jenis kerjaannya sebelum menebak urutan dari posisi baris.

Coba contoh tambahan dari editor ini di Console browser:

```js
console.log('mulai')
setTimeout(() => {
  console.log('timer')
}, 0)
Promise.resolve().then(() => {
  console.log('promise')
})
console.log('selesai')
```

Console menampilkan `mulai`, `selesai`, `promise`, lalu `timer`. Dua log pertama ikut eksekusi sinkron. Setelah itu microtask dari Promise mendapat giliran, baru callback timer. Urutan ini berlaku untuk [event loop browser](https://html.spec.whatwg.org/multipage/webappapis.html#event-loop-processing-model). Kalau lagi debugging di backend, pakai [panduan event loop Node.js](https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick) karena runtime itu punya fase dan antrean sendiri.

## Kenapa halaman bisa macet?

Bagian yang paling gampang dibayangkan justru [GIF kucing dan teks yang bisa diseleksi lagi setelah loop dipindah ke timer](https://www.youtube.com/watch?v=qU3POeBk-0E&t=1490s). Di versi pertama, `while (true)` terus menahan task yang sedang berjalan. Di versi dengan timer, tiap callback selesai dulu sebelum putaran berikutnya jalan. Di sela-selanya browser punya kesempatan [merespons input dan memperbarui tampilan](https://html.spec.whatwg.org/multipage/webappapis.html#event-loop-processing-model).

[Demo sempat mengaitkan pesan `Maximum call stack size exceeded` dengan `while (true)`](https://www.youtube.com/watch?v=qU3POeBk-0E&t=1239s) dan [menyebut `alert()` sebagai satu-satunya hal yang memblokir halaman](https://www.youtube.com/watch?v=qU3POeBk-0E&t=1334s). [Stack overflow](https://tc39.es/ecma262/multipage/executable-code-and-execution-contexts.html#sec-execution-contexts) berkaitan dengan penumpukan pemanggilan fungsi, misalnya rekursi sinkron yang terlalu dalam. Loop kosong `while (true) {}` bisa menahan main thread tanpa menambah frame di stack. `alert()` memang bisa [menunggu dialog ditutup](https://html.spec.whatwg.org/multipage/timers-and-user-prompts.html#simple-dialogs), dan demo loop itu sendiri sudah menunjukkan cara lain halaman bisa tertahan.

Saat [membungkus tujuh kado](https://www.youtube.com/watch?v=qU3POeBk-0E&t=313s), obrolannya memakai dua susunan kerja. Pada satu susunan, anak berikutnya menunggu bagian sebelumnya. Pada susunan lain, tiap anak bisa menyelesaikan kado sendiri. Pakai analoginya untuk bertanya siapa menunggu siapa, sebab ketergantungan seperti itu ditentukan oleh pekerjaanmu. Browser juga bisa menjalankan JavaScript di [Web Worker](https://html.spec.whatwg.org/multipage/workers.html#a-background-number-crunching-worker) supaya komputasi berat punya tempat kerja di luar main thread.

Salah satu host baru selesai mengerjakan [tiket agar iklan tidak muncul untuk member berbayar](https://www.youtube.com/watch?v=qU3POeBk-0E&t=2683s) hari itu. Pengecekan member memanggil API, sementara bagian iklan bisa mulai menyiapkan diri. Solusi yang mereka ceritakan memakai [custom event](https://dom.spec.whatwg.org/#interface-customevent) ketika hasil pengecekan siap. Bagian iklan menunggu hasil itu sebelum mengambil keputusan.

Kalau memakai pola itu, pasang listener sebelum mengecek status. [`dispatchEvent()`](https://dom.spec.whatwg.org/#dom-eventtarget-dispatchevent) memanggil listener yang sudah terpasang saat itu juga. Kalau statusnya perlu dibaca lagi setelah halaman berganti bagian, simpan hasil pengecekan supaya kode yang baru dipasang juga bisa mengetahuinya. Gunakan hasil API sebagai tanda siap. Menunggu sekian milidetik pakai timer tidak menjamin pengecekannya sudah selesai.

## Apa yang sebenarnya ditunggu oleh await?

[`await`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await#description) menunda lanjutan fungsi async sampai Promise-nya selesai. Obrolan sempat menyebut bahwa [rendering berhenti sambil menunggu API](https://www.youtube.com/watch?v=qU3POeBk-0E&t=3664s). Browser masih bisa merender bagian yang sudah siap. Yang tertunda adalah bagian yang baru kamu tampilkan setelah `await`.

[Contoh user dan postingan terbaru](https://www.youtube.com/watch?v=qU3POeBk-0E&t=3557s) cocok buat membedakan dua jenis penantian. Kalau kamu perlu ID dari respons user untuk membentuk URL berikutnya, tunggu ID itu dulu. Kalau postingan terbaru sama untuk semua pengunjung, mulai request keduanya sebelum menunggu hasil. [`Promise.all`](https://tc39.es/ecma262/multipage/control-abstraction-objects.html#sec-promise.all) bisa dipakai saat tampilanmu perlu kedua hasil sekaligus.

Saat salah satunya gagal, Promise gabungan bisa langsung reject. Operasi lain yang telanjur dimulai bisa tetap berjalan, karena algoritme `Promise.all` hanya mengatur hasil gabungannya. Kalau widget di halaman bisa dipakai walau salah satu sumber data gagal, [`Promise.allSettled`](https://tc39.es/ecma262/multipage/control-abstraction-objects.html#sec-promise.allsettled) memberi hasil berhasil atau gagal untuk tiap operasi setelah semuanya selesai.

Obrolan juga sempat berhenti pada [respons 401 yang lolos dari `catch`](https://www.youtube.com/watch?v=qU3POeBk-0E&t=3374s). [`fetch()`](https://fetch.spec.whatwg.org/#fetch-method) masih bisa menghasilkan objek `Response` untuk status HTTP tersebut. Cek [`response.ok`](https://fetch.spec.whatwg.org/#dom-response-ok) kalau kode kamu menganggap respons di luar 2xx sebagai kegagalan. Kalau kedua request dikelompokkan dengan `Promise.all`, taruh pemeriksaan itu di masing-masing fungsi pengambil data supaya kegagalan HTTP ikut terbaca di hasil gabungan.

Soal API yang tersedia, episode 2022 ini sempat menyebut `fetch` di Node.js sebagai barang baru. Per Desember 2026, kamu sudah bisa mengandalkan [`fetch` bawaan di lini Node.js yang didukung](https://nodejs.org/api/globals.html#fetch). Fitur itu tersedia tanpa flag sejak Node.js 18 dan keluar dari status eksperimental pada versi 21.

Kalau log keluar dalam urutan yang bikin bingung, tandai dulu baris sinkron, lanjutan Promise, dan callback timer. Untuk dua request, gambar ketergantungan datanya sebelum menambah `await`. Kalau masalahnya halaman terasa macet, cari bagian yang lama menguasai main thread, seperti di demo GIF tadi. Obrolan tentang [Island Architecture](/episodes/1p7nM1Yr6tw-ngobrolin-island-architecture-ngobrolin-web-ep1/) melanjutkan pertanyaan itu dari sisi kapan JavaScript untuk komponen perlu dimuat.
