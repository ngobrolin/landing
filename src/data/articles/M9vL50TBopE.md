## Banyak tes belum berarti aman

Saat membahas agent yang menulis terlalu banyak tes, salah satu host bercerita baru saja [merapikan aplikasi yang sudah punya 4.000 tes](https://www.youtube.com/watch?v=M9vL50TBopE&t=2541s). Deploy jadi lama, lalu dia meminta model AI membuang tes yang dianggap tidak penting. Masalah lain yang mereka ceritakan: [tes A gagal, lalu begitu A dibenarkan, tes B yang gagal](https://www.youtube.com/watch?v=M9vL50TBopE&t=2575s). Mana yang benar sudah susah dijawab, karena pembuat aplikasinya tidak lagi mengikuti kodenya.

Coverage tinggi juga bisa menipu. Dalam [sebuah penelitian tentang tes buatan LLM](https://arxiv.org/html/2506.02954v6#S2.SS1), ada kasus dengan coverage baris dan cabang 100%, tapi tesnya cuma menangkap 4% dari kesalahan yang sengaja disisipkan. Semua baris dan cabangnya sempat dijalankan, tapi sebagian besar perubahan pada kode tidak membuat tesnya gagal.

Saat merapikan tes, tanyakan aturan apa yang dijaga tiap tes. Kalau dua tes memakai skenario yang sama dan memeriksa hasil yang sama, gabungkan. Kalau tujuan sebuah tes belum jelas, cari tahu dulu kasus apa yang tidak terjaga lagi kalau tes itu dibuang. Simpan tes yang lahir dari bug sungguhan dan tes untuk alur yang menyangkut uang, login, atau data pengguna.

## Tulis aturannya sebelum agent mulai

Kalau agent menulis kode dan tesnya sekaligus, salah paham yang sama bisa masuk ke dua-duanya. Tesnya lolos, fiturnya tetap keliru. Jadi tentukan dulu perilaku yang kamu mau, dengan bahasa biasa.

Contoh dari episode adalah [login](https://www.youtube.com/watch?v=M9vL50TBopE&t=2710s): email benar dengan password salah, email salah dengan password benar, dan seterusnya. Tambahkan yang sering terlewat, misalnya akun yang diblokir. Lalu kerjakan berurutan:

- Minta agent menulis tes dari daftar itu, dan pastikan tesnya gagal dulu.
- Baca dulu tesnya, terutama hasil yang diperiksa.
- Baru minta implementasinya. Kalau agent mengubah tes supaya lolos, minta alasannya sebelum kamu terima.

Tulis juga perintah tesnya di `AGENTS.md` atau `CLAUDE.md`. Dokumentasi Claude Code menyarankan [memberi agent pemeriksaan yang hasilnya lolos atau gagal](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run), lalu meminta bukti berupa perintah dan output-nya. Kalimat "semua tes lolos" saja belum cukup.

## Cari kasus yang tidak terpikirkan

Daftar tadi hanya berisi kasus yang kamu ingat. Bagaimana kalau ada yang [memasukkan emoji atau script ke kolom password](https://www.youtube.com/watch?v=M9vL50TBopE&t=2734s)? Di sini para host mengenalkan fuzz testing dan property-based testing.

Fuzz testing digambarkan seperti [loop yang mencoba semua karakter](https://www.youtube.com/watch?v=M9vL50TBopE&t=2774s). Kombinasinya terlalu banyak untuk dicoba semua. Fuzzer mengirim [input acak, rusak, atau yang sudah dikenal berbahaya](https://community.owasp.org/Fuzzing), lalu melihat apakah programnya bermasalah. Cocok untuk parser, upload file, dan API yang menerima data dari luar.

Property-based testing disamakan dengan [library faker](https://www.youtube.com/watch?v=M9vL50TBopE&t=2813s). Input acak memang bagian darinya, tapi intinya ada di aturan yang harus selalu benar.

Ini contoh tambahan dari editor. Aturannya: potongan boleh melebihi harga, dan kalau itu terjadi totalnya 0. Versi pertama `total.ts` lupa menangani aturan itu:

```ts
export function hitungTotal(
  harga: number,
  potongan: number,
) {
  return harga - potongan
}
```

Pasang [`fast-check` dan `@fast-check/vitest`](https://fast-check.dev/docs/get-started/setting-up-your-test-environment/property-based-testing-with-vitest/) di proyek Vitest kamu, lalu tulis `total.test.ts`:

```ts
import { test, fc } from "@fast-check/vitest"
import { expect } from "vitest"
import { hitungTotal } from "./total"

const rupiah = fc.nat({ max: 10_000_000 })

test.prop([rupiah, rupiah])(
  "total antara 0 dan harga",
  (harga, potongan) => {
    const total = hitungTotal(harga, potongan)
    expect(total).toBeGreaterThanOrEqual(0)
    expect(total).toBeLessThanOrEqual(harga)
  },
)
```

Tes ini gagal dan melaporkan `[0,1]`: harga 0, potongan 1, total minus. fast-check [mengecilkan input yang gagal](https://fast-check.dev/docs/introduction/why-property-based/) supaya gampang dibaca. Ganti isi fungsinya dengan `return Math.max(0, harga - potongan)`, dan tesnya lolos.

Simpan kasus itu sebagai tes biasa. Tambahkan juga contoh dengan angka pasti, misalnya harga 100 dipotong 30 jadi 70, karena fungsi yang selalu mengembalikan 0 pun lolos dari tes di atas.

## Rusak kodenya, lihat apakah tesnya protes

Mutation testing tidak dibahas di episode, tapi berguna untuk menilai tes sebanyak tadi. [Stryker](https://stryker-mutator.io/docs/) mengubah kode kamu sedikit, misalnya `>=` jadi `>`, lalu menjalankan tesnya. Kalau semua tes tetap lolos, mungkin ada tes yang kurang.

Mulai dari satu file berisi aturan bisnis, karena prosesnya bisa lama. Setelah itu pakai [mode incremental](https://stryker-mutator.io/docs/stryker-js/incremental/) supaya Stryker bisa memakai ulang hasil lama untuk kode dan tes yang tidak berubah.

Di percobaan kami dengan StrykerJS 10.2 dan `test.prop`, beberapa perubahan dilaporkan lolos padahal tesnya gagal saat dijalankan langsung, dan laporannya baru benar setelah seed tesnya ditetapkan. Kalau hasilnya janggal, coba sendiri perubahan itu dengan seed yang sama.

## Perlu sampai formal verification?

Formal verification membuktikan kode memenuhi aturannya secara matematis, dengan bahasa seperti [Lean](https://lean-lang.org/). Para host mengaku [belum paham membacanya](https://www.youtube.com/watch?v=M9vL50TBopE&t=2845s), dan untuk kebanyakan aplikasi web kamu bisa mulai tanpa itu. Bukti juga hanya sebaik aturan yang kamu tulis.

[TanStack Oracles](https://tanstack.com/blog/introducing-tanstack-oracles) sempat disebut [mirip formal verification](https://www.youtube.com/watch?v=M9vL50TBopE&t=2402s). Bedanya, Oracles [menjalankan kode asli dengan banyak input](https://tanstack.com/oracles/latest/docs/intro) lalu membandingkan hasilnya dengan hitungan model acuan. Itu tes, bukan pembuktian. Oracles diperkenalkan sebagai pratinjau pada awal Desember 2026, jadi coba di proyek kecil dulu.

Ada juga dugaan bahwa unit test dan E2E [mungkin mulai dianggap usang](https://www.youtube.com/watch?v=M9vL50TBopE&t=2481s). Cara-cara di atas melengkapi tes biasa. Untuk alur dari klik sampai selesai, kamu tetap butuh E2E, seperti yang dibahas di [Testing dengan Playwright](/episodes/80Cnky1uvyk-testing-dengan-playwright-ngobrolin-web/).

## Sebelum merge

Para host menggambarkan [agent yang mengerjakan 5 sampai 10 fitur sekaligus](https://www.youtube.com/watch?v=M9vL50TBopE&t=2014s), dengan perubahan ribuan baris yang tidak mungkin dibaca satu per satu. Karena itu, minta PR kecil dengan satu perilaku per PR. Di GitHub, wajibkan [status check lolos sebelum merge](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-status-checks-before-merging) supaya tes di CI tidak bisa dilewati begitu saja. Pakai waktu review untuk login, pembayaran, izin akses, dan migrasi database.

Setelah rilis, cek [apakah insiden bertambah atau berkurang](https://www.youtube.com/watch?v=M9vL50TBopE&t=3425s) sejak memakai AI, seperti usul di episode. Kamu bisa memakai [change fail rate](https://dora.dev/guides/dora-metrics/) dari DORA: jumlah deployment yang butuh tindakan segera, misalnya rollback atau hotfix, dibagi jumlah semua deployment aplikasi itu.

Minggu ini, pilih satu fitur buatan agent. Tulis tiga aturannya, cek apakah tiap aturan punya tes, lalu rusak kodenya dengan sengaja. Kalau tesnya diam saja, perbaiki tes itu sebelum meminta fitur baru. Kalau belum punya test runner, mulai dari [Vitest atau Jest](/episodes/yfgMjKu89u0-serba-serbi-pengujian-vitest-jest-dkk-ngobrolin-web/).
