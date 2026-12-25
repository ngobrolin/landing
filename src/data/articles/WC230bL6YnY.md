## Jangan hafalkan singkatannya

SSR dan SSG sama-sama diawali dua huruf S, padahal [kepanjangannya beda jauh](https://www.youtube.com/watch?v=WC230bL6YnY&t=275s): *server-side rendering* dan *static site generation*. Salah satu host mengaku ini menyebalkan waktu baru belajar web. Sarannya, lihat dulu masalah yang mau diselesaikan tiap metode.

Semuanya berawal dari file HTML yang diketik manual. Kalau ada 20 halaman dan footer-nya berubah, [dua puluh file itu harus diedit satu per satu](https://www.youtube.com/watch?v=WC230bL6YnY&t=497s). Lalu muncul Perl dan PHP yang [merakit halaman di server setiap kali diminta](https://www.youtube.com/watch?v=WC230bL6YnY&t=696s). Waktu itu belum ada yang menyebutnya SSR.

Setelah browser makin kuat, pekerjaan itu dipindah ke klien. Server cukup mengirim data, dan [JavaScript yang menyusunnya jadi HTML](https://www.youtube.com/watch?v=WC230bL6YnY&t=1552s). Menurut mereka, dorongan utamanya [kebutuhan real-time, seperti melihat email baru tanpa menekan F5](https://www.youtube.com/watch?v=WC230bL6YnY&t=1434s).

## Apa yang dirasakan pengunjung?

Di [CSR](https://web.dev/articles/rendering-on-the-web#client-side), server bisa cepat mengirim HTML yang nyaris kosong. Pengunjung masih harus menunggu JavaScript dan datanya sampai isi halaman muncul. Mereka membandingkannya dengan [layar loading di zaman Flash](https://www.youtube.com/watch?v=WC230bL6YnY&t=2542s).

Di [SSR](https://web.dev/articles/rendering-on-the-web#server-side), HTML yang datang sudah berisi konten. Biayanya ada di depan: server perlu mengambil data dan merakit halaman, jadi [byte pertama bisa datang lebih lambat](https://www.youtube.com/watch?v=WC230bL6YnY&t=3254s). Kalau hasilnya boleh dipakai bersama, [simpan di cache](https://www.youtube.com/watch?v=WC230bL6YnY&t=3900s). Bagian ini dibahas lebih jauh di [Ngobrolin Cache](/episodes/m7rsN2Wmb78-ngobrolin-cache-ngobrolin-web/).

Di [SSG](https://web.dev/articles/rendering-on-the-web#static), HTML dibuat saat build dan tinggal dikirim, misalnya dari CDN. Kamu tidak harus pakai framework JavaScript. Salah satu host pernah [membuat HTML dari WordPress, mengunggahnya ke S3, lalu menyajikannya lewat CloudFront](https://www.youtube.com/watch?v=WC230bL6YnY&t=2942s). Waktu episode direkam, proyek itu masih aktif.

Baik SSR maupun SSG masih bisa punya bagian interaktif. Contoh di episode adalah [jumlah like di artikel statis](https://www.youtube.com/watch?v=WC230bL6YnY&t=2889s). Judul dan isi artikelnya jarang berubah, tapi angka like bisa berubah kapan saja. *Hydration* [memasang logika JavaScript pada HTML yang sudah dirender](https://react.dev/reference/react-dom/client/hydrateRoot#hydrating-server-rendered-html). Setelah itu, komponennya bisa mengambil jumlah like terbaru.

## ISR menambal masalah SSG yang mana?

Bayangkan situs berita dengan sejuta artikel. Kalau satu menu berubah, [masa harus membuat ulang sejuta halaman](https://www.youtube.com/watch?v=WC230bL6YnY&t=3072s)? File yang sudah jadi gampang disajikan ke banyak orang. [Yang berat adalah membuatnya](https://www.youtube.com/watch?v=WC230bL6YnY&t=3096s). Karena itu, mereka menyarankan situs dengan banyak konten [menghindari SSG biasa](https://www.youtube.com/watch?v=WC230bL6YnY&t=3560s).

Jumlah artikel saja belum cukup jadi alasan. Ukur dulu lama build-nya dan lihat seberapa sering menu atau bagian bersama lain berubah. Kalau masih nyaman ditunggu, SSG tetap bisa dipakai.

*Incremental static regeneration* (ISR) mengurangi masalah itu. Di episode, ISR dijelaskan sebagai [build ulang untuk halaman yang berubah saja](https://www.youtube.com/watch?v=WC230bL6YnY&t=3790s). Contohnya blog pribadi yang tadinya terbit sebulan sekali, lalu jadi tiga atau empat kali. Penulisnya mulai malas kalau tiap posting harus menunggu semua halaman dibuat ulang.

Contohnya di Next.js tanpa Cache Components. Saat masa berlaku halaman habis, [pengunjung berikutnya masih menerima versi lama](https://nextjs.org/docs/app/guides/incremental-static-regeneration#time-based-revalidation) sambil versi baru dibuat di belakang layar. Kamu juga bisa menandai satu halaman kedaluwarsa begitu artikelnya disunting. Halaman yang belum dibuat saat build bisa [dibuat ketika pertama kali diminta](https://nextjs.org/docs/app/guides/incremental-static-regeneration), jadi sejuta artikel tidak harus selesai di satu build.

Peringatan mereka soal [menu dan logo yang muncul di semua halaman](https://www.youtube.com/watch?v=WC230bL6YnY&t=3822s) masih berlaku. Semua halaman perlu diperbarui, tapi kerjanya bisa dicicil. Next.js bisa [menandai seluruh data kedaluwarsa](https://nextjs.org/docs/app/api-reference/functions/revalidatePath#revalidating-all-data), lalu memperbarui tiap halaman saat dikunjungi.

Sebelum mencoba, cek dua hal. ISR [tidak jalan di static export](https://nextjs.org/docs/app/guides/incremental-static-regeneration#caveats), jadi hosting file statis saja tidak cukup. Per Desember 2026, template App Router dari `create-next-app` juga [mengaktifkan Cache Components secara bawaan](https://nextjs.org/docs/app/api-reference/cli/create-next-app). Kalau fitur itu aktif, ikuti [panduan ISR untuk Cache Components](https://nextjs.org/docs/app/guides/incremental-static-regeneration-cache-components).

## Apakah CSR masih buruk untuk SEO?

Obrolan mengingat masa ketika Googlebot [belum bisa menjalankan JavaScript](https://www.youtube.com/watch?v=WC230bL6YnY&t=2596s), sehingga bot diberi HTML khusus. Sekarang [Google merender halaman dengan Chromium](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics#how-googlebot-processes-javascript) sebelum mengindeksnya. Halaman bisa menunggu giliran dirender, dan bot lain belum tentu menjalankan JavaScript. Google tetap menyarankan SSR atau pre-render.

HTML khusus bot sempat dikhawatirkan [kena penalti](https://www.youtube.com/watch?v=WC230bL6YnY&t=2651s). Menurut Google, cara itu [umumnya tidak dianggap cloaking selama isinya serupa](https://developers.google.com/search/docs/crawling-indexing/javascript/dynamic-rendering#cloaking), tapi sudah tidak disarankan karena menambah kerumitan.

## Pilih per halaman

Rekomendasi paling berguna di episode adalah [satu domain boleh memakai beberapa metode](https://www.youtube.com/watch?v=WC230bL6YnY&t=3720s). Mereka membayangkan Figma: halaman pemasarannya statis supaya cepat dan hemat, blognya memakai WordPress di server, dan aplikasinya dirender di klien.

- Blog pribadi yang terbit sebulan sekali cukup [memakai SSG di GitHub Pages](https://www.youtube.com/watch?v=WC230bL6YnY&t=3582s). Tidak perlu membayar server.
- [Dashboard internal](https://www.youtube.com/watch?v=WC230bL6YnY&t=3666s) yang interaktif dan tidak perlu muncul di Google bisa memakai CSR.
- Toko online atau situs berisi konten pengguna lebih cocok memakai SSR. Toko dengan SSG tetap bisa dibuat, tapi kalau [akal-akalannya sudah terlalu banyak](https://www.youtube.com/watch?v=WC230bL6YnY&t=3526s), pindah saja ke server.
- Kalau cuma sebagian halaman yang interaktif, lihat [island architecture](https://www.youtube.com/watch?v=WC230bL6YnY&t=3956s). Di Astro, kolom komentar bisa [baru diaktifkan saat terlihat di layar](https://docs.astro.build/en/reference/directives-reference/#clientvisible). Ceritanya ada di [Ngobrolin Island Architecture](/episodes/1p7nM1Yr6tw-ngobrolin-island-architecture-ngobrolin-web-ep1/).

## Bagaimana dengan HTML lewat WebSocket?

Menjelang akhir, mereka melirik [alat yang mengirim potongan HTML dari server](https://www.youtube.com/watch?v=WC230bL6YnY&t=4242s) dan menyebut [semuanya memakai WebSocket](https://www.youtube.com/watch?v=WC230bL6YnY&t=4354s). Yang cocok dengan gambaran itu adalah [Phoenix LiveView](https://hexdocs.pm/phoenix_live_view/Phoenix.LiveView.html), yang mulai dari HTTP lalu membuka koneksi tetap. [Livewire memakai request AJAX](https://livewire.laravel.com/docs/4.x/hydration), [Unpoly bekerja lewat request dan response HTTP](https://unpoly.com/up.protocol), dan [Turbo Streams di Hotwire](https://turbo.hotwired.dev/handbook/streams) bisa tiba lewat respons HTTP biasa, WebSocket, atau SSE. Jadi, kamu bisa mencoba pola ini tanpa menyiapkan server untuk ribuan koneksi yang terus terbuka.

Mulai dari halaman yang paling penting buat pengunjung. Tanyakan apakah isinya sama untuk semua orang, seberapa cepat harus berubah, dan apakah harus ditemukan lewat pencarian. Kalau isinya sama dan jarang berubah, mulai dari SSG. Tambahkan ISR, SSR, atau CSR di halaman yang jawabannya berbeda.
