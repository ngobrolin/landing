## Berangkat dari test yang tidak perlu memanggil API

Waktu [menulis unit test sambil live coding](https://www.youtube.com/watch?v=Viq69Sv_MrI&t=790s), salah satu host ingin mengganti pemanggilan HTTP dengan fungsi tiruan buatan sendiri. Solusinya kecil: jadikan pemanggil HTTP sebagai argumen. Kode aplikasi tetap bisa memakai client asli, sementara test mengirim penggantinya. Baru setelah itu dia bertanya apakah yang barusan dilakukan termasuk dependency injection.

Alasan praktisnya kelihatan saat mereka membuka [kode yang mengirim request ke Gemini](https://www.youtube.com/watch?v=Viq69Sv_MrI&t=2418s). Test tidak perlu menghubungi API sungguhan dan ikut kena rate limit. Host memakai client tiruan dengan metode `post` dan tetap menyediakan client asli sebagai default untuk pemanggilan biasa.

Default itu berguna kalau kamu sedang merapikan kode yang sudah punya banyak pemanggil. Kamu bisa membuka jalan bagi test tanpa harus mengubah semua pemanggilan di hari yang sama. Kalau keputusan memakai client tertentu perlu dipindah sepenuhnya keluar dari modul, jadikan argumen itu wajib dan pilih implementasinya saat aplikasi dirangkai. Memisahkan [pemilihan implementasi dari pemakaiannya](https://martinfowler.com/articles/injection.html#SeparatingConfigurationFromUse) adalah bagian yang paling terasa di sini.

## Apa yang berubah kalau Car menerima Engine?

Contoh [mobil dan mesin](https://www.youtube.com/watch?v=Viq69Sv_MrI&t=1560s) memindahkan satu baris penting. Kalau konstruktor `Car` memanggil `new Engine()`, `Car` ikut memilih mesinnya. Kalau konstruktornya menerima `engine`, kode yang membuat `Car` bisa menentukan mesinnya. Nama teknik ini [constructor injection](https://martinfowler.com/articles/injection.html#ConstructorInjectionWithPicocontainer).

Obrolan sempat menyimpulkan bahwa yang disuntik harus selalu berupa objek jadi. Itu berlaku buat contoh mobil, tapi JavaScript juga bisa [menerima fungsi sebagai argumen](https://developer.mozilla.org/en-US/docs/Glossary/First-class_Function). Kamu bisa memasukkan fungsi yang langsung dipanggil atau factory kalau pembuatannya perlu ditunda. Untuk kasus HTTP tadi, cukup tentukan operasi yang benar-benar dipakai.

Berikut contoh tambahan dari editor. `buatPenyimpan` menerima satu fungsi asinkron untuk menyimpan draft. Test memasukkan fungsi yang mencatat argumennya, jadi alur pemanggilan bisa diperiksa tanpa jaringan. Contoh ini bisa dijalankan sebagai modul Node.js dengan [test runner bawaan](https://nodejs.org/api/test.html#running-tests-from-the-command-line).

```js
import assert from "node:assert/strict"
import { test } from "node:test"

function buatPenyimpan(simpan) {
  return (judul) => simpan({ judul: judul.trim() })
}

test("menyimpan judul tanpa spasi di tepi", async () => {
  const tersimpan = []
  const simpanDraft = buatPenyimpan(async (draft) => {
    tersimpan.push(draft)
  })

  await simpanDraft(" Draft pertama ")
  assert.deepEqual(tersimpan, [{ judul: "Draft pertama" }])
})
```

Test ini memeriksa data yang diteruskan ke penyimpanan. Untuk memastikan implementasi asli bisa berbicara ke API atau database, tetap buat test yang memakai implementasi itu. Dengan mock, kamu bisa menguji logika fungsi tadi tanpa ikut menguji layanan luar.

## Kapan butuh adapter juga?

Di episode ada contoh [satu client untuk repo GitHub dan GitLab](https://www.youtube.com/watch?v=Viq69Sv_MrI&t=1184s). Kode pemanggil memilih layanan berdasarkan repo yang aktif. Client cukup tahu bahwa layanan yang diterimanya menyediakan operasi yang ia butuhkan, misalnya `pull`. Kalau dua layanan punya API berbeda, masing-masing adapter bisa menerjemahkan panggilan itu ke API asalnya.

Waktu membedakan keduanya, obrolan mampir ke [colokan kepala dua atau tiga buat perjalanan](https://www.youtube.com/watch?v=Viq69Sv_MrI&t=2008s). Adapter yang kamu bawa membuat colokan cocok dengan stopkontak yang berbeda. Injection menentukan bagaimana adapter itu sampai ke kode yang akan memakainya. Kamu bisa memakai dua pola itu bersamaan, atau cukup injection kalau kedua implementasi sudah punya bentuk yang cocok. [Fowler juga menyebut adapter](https://martinfowler.com/articles/injection.html#ANaiveExample) untuk komponen yang belum punya interface yang cocok.

Ada contoh yang lebih dekat ke JavaScript sehari-hari. Mereka melihat [`generateText` di AI SDK](https://www.youtube.com/watch?v=Viq69Sv_MrI&t=1320s) dan memperhatikan bahwa model dipilih di luar fungsi, lalu dimasukkan lewat opsi `model`. [Dokumentasi SDK saat ini](https://ai-sdk.dev/docs/reference/ai-sdk-core/generate-text) masih memperlihatkan pilihan itu. Kesimpulan mereka saat [membandingkan keduanya](https://www.youtube.com/watch?v=Viq69Sv_MrI&t=2238s): pilihan model yang dikirim ke fungsi itu contoh injection, sementara paket provider berperan sebagai adapter. Versi model yang disebut di rekaman hanya contoh dari waktu itu.

Kalau kamu memakai TypeScript, kontraknya bisa kecil, misalnya tipe yang hanya memuat satu metode `pull`. [TypeScript memeriksa kecocokan berdasarkan bentuk](https://www.typescriptlang.org/docs/handbook/type-compatibility.html), jadi adapter dan mock bisa memenuhi tipe yang sama tanpa mewarisi kelas induk yang sama. Di JavaScript biasa, sepakati juga soal bentuk hasil dan cara melaporkan error, karena punya nama metode yang sama saja belum menjamin perilakunya cocok.

## Harus pakai container atau ikut SOLID dulu?

[Artikel yang dibaca di episode](https://www.youtube.com/watch?v=Viq69Sv_MrI&t=1530s) menyebut dua istilah lain tanpa sempat mengurainya. [Inversion of Control](https://martinfowler.com/bliki/InversionOfControl.html) lebih luas dan mencakup situasi saat framework memanggil balik kode kamu. [Dependency Inversion](https://cleancoders.com/episode/clean-code-episode-13) membahas arah ketergantungan: kebijakan tingkat tinggi bertumpu pada abstraksi, sehingga detail seperti HTTP client bisa diganti. Dependency injection adalah cara memasok implementasi. Kamu masih bisa menginjeksi kelas konkret dan tetap terikat erat pada API kelas itu.

Container bisa merangkai dependency ketika hubungan antarkomponen mulai banyak. Untuk satu client, satu argumen sudah cukup. Jejaknya juga mudah diikuti: buka pemanggil, lihat apa yang dikirim, lalu buka fungsi yang menerima.

Kalau ada unit test yang harus menghubungi jaringan hanya karena fungsi membuat client sendiri, mulai dengan mengeluarkan penciptaan client itu. Suntikkan satu fungsi atau objek kecil, lalu tulis satu test yang menangkap panggilannya. Tambah adapter saat bentuk API berbeda dan pertimbangkan container saat perangkaiannya sendiri mulai sulit diikuti. Kalau ingin melihat pola lain yang sempat disinggung, ada [Ngobrolin Design Pattern](/episodes/utmuHV8-MAU-ngobrolin-design-pattern-ngobrolin-web/).
