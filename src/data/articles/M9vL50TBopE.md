## Banyak tes belum berarti aman

Salah satu host baru saja [membereskan aplikasi yang sudah punya 4.000 tes](https://www.youtube.com/watch?v=M9vL50TBopE&t=2541s). Agent yang menulisnya, dan deploy jadi lama. Akhirnya dia meminta model AI membuang tes yang tidak penting. Masalah lain yang mereka ceritakan: [tes A gagal, lalu begitu A dibenarkan, tes B yang gagal](https://www.youtube.com/watch?v=M9vL50TBopE&t=2575s). Mana yang benar sudah susah dijawab, karena pembuat aplikasinya tidak lagi mengikuti kodenya.

Coverage tinggi juga bisa menipu. Dalam [sebuah penelitian tentang tes buatan LLM](https://arxiv.org/html/2506.02954v6), ada kasus dengan coverage baris dan cabang 100%, tapi tesnya cuma menangkap 4% dari kesalahan yang sengaja disisipkan. Semua baris dijalankan, hasilnya hampir tidak diperiksa.

Saat merapikan tes, tanyakan aturan apa yang dijaga tiap tes. Kalau jawabannya tidak ada, atau sama dengan tes lain, hapus. Simpan tes yang lahir dari bug sungguhan dan tes untuk alur yang menyangkut uang, login, atau data pengguna.

## Tulis aturannya sebelum agent mulai

Kalau agent menulis kode dan tesnya sekaligus, salah paham yang sama bisa masuk ke dua-duanya. Tesnya lolos, fiturnya tetap keliru. Jadi tentukan dulu perilaku yang kamu mau, dengan bahasa biasa.

Contoh dari episode adalah [login](https://www.youtube.com/watch?v=M9vL50TBopE&t=2710s): email benar dengan password salah, email salah dengan password benar, dan seterusnya. Tambahkan yang sering terlewat, misalnya akun yang diblokir. Lalu kerjakan berurutan:

- Minta agent menulis tes dari daftar itu, dan pastikan tesnya gagal dulu.
- Baca tesnya. Ini jauh lebih pendek daripada membaca ribuan baris kode.
- Baru minta implementasinya. Kalau agent mengubah tes supaya lolos, minta alasannya sebelum kamu terima.

Tulis juga perintah tesnya di `AGENTS.md` atau `CLAUDE.md`. Dokumentasi Claude Code menyarankan [memberi agent pemeriksaan yang hasilnya lolos atau gagal](https://code.claude.com/docs/en/best-practices#give-claude-a-check-to-run), lalu meminta bukti berupa perintah dan output-nya. Kalimat "semua tes lolos" saja belum cukup.

## Cari kasus yang tidak terpikirkan

Daftar tadi hanya berisi kasus yang kamu ingat. Bagaimana kalau ada yang [memasukkan emoji atau script ke kolom password](https://www.youtube.com/watch?v=M9vL50TBopE&t=2734s)? Di sini para host mengenalkan fuzz testing dan property-based testing. Penjelasannya perlu dilengkapi sedikit.

Fuzz testing digambarkan seperti [loop yang mencoba semua karakter](https://www.youtube.com/watch?v=M9vL50TBopE&t=2774s). Kombinasinya terlalu banyak untuk dicoba semua. Fuzzer mengirim [input acak, rusak, atau yang sudah dikenal berbahaya](https://community.owasp.org/Fuzzing), lalu melihat apakah programnya bermasalah. Cocok untuk parser, upload file, dan API yang menerima data dari luar.

Property-based testing disamakan dengan [library faker yang pintar](https://www.youtube.com/watch?v=M9vL50TBopE&t=2799s). Input acak memang bagian darinya, tapi intinya ada di aturan yang harus selalu benar. Ini contoh tambahan dari editor dengan [fast-check dan Vitest](https://fast-check.dev/docs/get-started/setting-up-your-test-environment/property-based-testing-with-vitest/):

```ts
import { test, fc } from "@fast-check/vitest"
import { expect } from "vitest"
import { hitungTotal } from "./total"

const rupiah = fc.nat({ max: 10_000_000 })

test.prop([rupiah, rupiah])(
  "total masuk akal",
  (harga, potongan) => {
    const total = hitungTotal(harga, potongan)
    expect(total).toBeGreaterThanOrEqual(0)
    expect(total).toBeLessThanOrEqual(harga)
  },
)
```

Waktu kami jalankan pada fungsi yang isinya cuma `harga - potongan`, tes ini gagal dan melaporkan `[0,1]`: harga 0, potongan 1, total minus. fast-check memang [mengecilkan input yang gagal](https://fast-check.dev/docs/introduction/why-property-based/) supaya gampang dibaca. Salin kasus itu jadi tes biasa.

Tetap pakai contoh dengan angka pasti, misalnya harga 100 dipotong 30 jadi 70. Fungsi yang selalu mengembalikan 0 juga lolos dari aturan di atas.

## Rusak kodenya, lihat apakah tesnya protes

Mutation testing tidak dibahas di episode, tapi menjawab masalah 4.000 tes tadi. [Stryker](https://stryker-mutator.io/docs/) mengubah kode kamu sedikit, misalnya `>=` jadi `>`, lalu menjalankan tesnya. Kalau semua tes tetap lolos, mungkin ada tes yang kurang.

Mulai dari satu file berisi aturan bisnis, karena prosesnya bisa lama. Setelah itu pakai [mode incremental](https://stryker-mutator.io/docs/stryker-js/incremental/) supaya hanya perubahan yang diperiksa. Untuk sekarang, jalankan dengan tes biasa. Di percobaan kami, `test.prop` membuat Stryker salah melaporkan satu perubahan sebagai lolos.

## Perlu sampai formal verification?

Formal verification membuktikan kode memenuhi aturannya secara matematis, dengan bahasa seperti [Lean](https://lean-lang.org/). Para host mengaku [belum paham membacanya](https://www.youtube.com/watch?v=M9vL50TBopE&t=2838s), dan untuk kebanyakan aplikasi web kamu bisa mulai tanpa itu. Bukti juga hanya sebaik aturan yang kamu tulis.

[TanStack Oracles](https://tanstack.com/blog/introducing-tanstack-oracles) sempat disebut [mirip formal verification](https://www.youtube.com/watch?v=M9vL50TBopE&t=2402s). Bedanya, Oracles [menjalankan kode asli dengan banyak input](https://tanstack.com/oracles/latest/docs/intro) dan membandingkan hasilnya. Itu tes, bukan pembuktian. Saat episode ini tayang statusnya masih pratinjau awal, jadi coba di proyek kecil dulu.

Ada juga dugaan bahwa unit test dan E2E [mungkin mulai dianggap usang](https://www.youtube.com/watch?v=M9vL50TBopE&t=2481s). Itu pendapat di obrolan. Cara-cara di atas melengkapi tes biasa. Untuk alur dari klik sampai selesai, kamu tetap butuh E2E, seperti yang dibahas di [Testing dengan Playwright](/episodes/80Cnky1uvyk-testing-dengan-playwright-ngobrolin-web/).

## Masih perlu pull request?

Menurut para host, alur Git terasa lambat saat [agent mengerjakan 5 sampai 10 fitur sekaligus](https://www.youtube.com/watch?v=M9vL50TBopE&t=2004s) di worktree terpisah. Mereka mencontohkan Amp yang [langsung push ke main](https://www.youtube.com/watch?v=M9vL50TBopE&t=2032s). Menurut dokumentasinya, Amp memang begitu secara bawaan, tapi agent [menjalankan seluruh tes sebelum push](https://ampcode.com/docs/orbs/shipping#the-default-ship-flow). Tim juga bisa memilih push ke branch.

TanStack Source awalnya disebut [pengganti Git](https://www.youtube.com/watch?v=M9vL50TBopE&t=1969s), lalu mereka menduga [masih berbasis Git](https://www.youtube.com/watch?v=M9vL50TBopE&t=2183s). Dugaan kedua yang benar. Source adalah [tempat hosting repo yang tetap memakai Git, issue, dan pull request](https://tanstack.com/blog/tanstack-source-private-beta#what-we-set-out-to-build). Di sana pun manusia yang menyetujui perubahan, kecuali admin menyalakan auto-merge.

Untuk tim kecil, pertahankan PR dan buat ukurannya kecil. Di GitHub, wajibkan [status check lolos sebelum merge](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches#require-status-checks-before-merging). Pakai waktu review untuk login, pembayaran, izin akses, dan migrasi database.

## Ukur error, bukan jumlah PR

Salah satu host tidak pernah menilai timnya dari jumlah PR atau baris kode, karena [angkanya gampang diakali](https://www.youtube.com/watch?v=M9vL50TBopE&t=3198s). Usul lain di obrolan yang dianggap lebih relevan: hitung [apakah insiden bertambah atau berkurang](https://www.youtube.com/watch?v=M9vL50TBopE&t=3425s) sejak memakai AI.

DORA punya ukuran yang dekat dengan itu: [change fail rate](https://dora.dev/guides/dora-metrics/), yaitu bagian deploy yang harus segera diperbaiki atau dibatalkan. Catat jumlah deploy dan perbaikan daruratnya tiap minggu, lalu bandingkan untuk aplikasi yang sama.

Minggu ini, pilih satu fitur buatan agent. Tulis tiga aturannya, cek apakah tiap aturan punya tes, lalu rusak kodenya dengan sengaja. Kalau tesnya diam saja, perbaiki tes itu sebelum meminta fitur baru. Kalau belum punya test runner, mulai dari [Vitest atau Jest](/episodes/yfgMjKu89u0-serba-serbi-pengujian-vitest-jest-dkk-ngobrolin-web/).
