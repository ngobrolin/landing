## Kapan session lebih masuk akal?

Pembahasan ini berangkat dari [pertanyaan penonton soal keamanan PHP session dibanding JWT](https://www.youtube.com/watch?v=3C-psD7dx9w&t=1866s). Obrolannya malah sampai ke pertanyaan yang lebih gampang dijawab: aplikasinya jalan di berapa mesin? Kalau satu VM merender halaman sekaligus menangani login, pilihan yang dianggap lebih simpel waktu itu adalah session.

Dalam [session di server](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#session-id-content-or-value), browser biasanya cuma membawa ID lewat cookie. Server pakai ID itu untuk mengambil data sesi. Saat logout, server bisa langsung mengakhiri sesi yang bersangkutan.

Contohnya berubah saat mereka membayangkan [container yang bisa kembang-kempis](https://www.youtube.com/watch?v=3C-psD7dx9w&t=1940s). Kalau pengguna login di mesin A dan request berikutnya masuk ke B, bagaimana B membaca sesi yang cuma ada di memori A? Salah satu jawaban di episode: taruh sesi di Redis atau database yang bisa dibaca keduanya.

Kalau tiap API sudah punya kunci dan konfigurasi yang tepat, ia bisa [memverifikasi JWT sendiri](https://www.rfc-editor.org/rfc/rfc9068.html#section-4). Kamu bisa menghemat satu lookup ke penyimpanan sesi di tiap request, dengan biaya mengurus kunci, masa berlaku token, dan perubahan izin.

JWT juga dianggap praktis kalau [frontend dan backend terpisah](https://www.youtube.com/watch?v=3C-psD7dx9w&t=2064s). Kamu masih bisa pakai sesi selama browser boleh [mengirim cookie ke API](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie). Bagian itu dibahas juga di [Ngobrolin Cookies](/episodes/KPZ-BgtX1kk-ngobrolin-cookies-ngobrolin-web-ep17/).

## Apa yang bisa dibaca dari JWT?

Obrolannya sempat nyangkut di cara baca JWT. Ternyata, seperti yang mereka [temukan di bagian pengantar](https://www.youtube.com/watch?v=3C-psD7dx9w&t=270s), [RFC 7519](https://www.rfc-editor.org/rfc/rfc7519.html#section-1) menyarankan bunyi *jot*. Salah satu host bilang selama ini dia selalu mengeja hurufnya.

[Contoh di debugger](https://www.youtube.com/watch?v=3C-psD7dx9w&t=1464s) menunjukkan [tiga bagian yang dipisahkan titik](https://www.rfc-editor.org/rfc/rfc7515.html#section-3.1). Header menyebut algoritme, bagian tengah memuat klaim seperti `sub`, `name`, dan `admin`, lalu bagian terakhir membawa hasil penandatanganan.

Sebelum membuka debugger, sempat terucap bahwa payload bisa di-*decrypt*. Begitu [dicoba di debugger](https://www.youtube.com/watch?v=3C-psD7dx9w&t=1510s), mereka menunjukkan bahwa prosesnya cuma *decode* [Base64url](https://www.rfc-editor.org/rfc/rfc7515.html#section-2), jadi siapa pun yang memegang token contoh itu bisa membaca klaimnya. Bawa klaim seperlunya. Kalau isinya perlu dirahasiakan, JWT punya [bentuk terenkripsi lewat JWE](https://www.rfc-editor.org/rfc/rfc7519.html#section-3).

Obrolan sempat menyebut private key untuk verifikasi. Pada [skema asimetris](https://www.rfc-editor.org/rfc/rfc7518.html#section-3.3), penerbit menandatangani dengan private key dan API memeriksa dengan public key. Contoh mereka memakai [HS256](https://www.rfc-editor.org/rfc/rfc7518.html#section-3.2), yang memakai secret yang sama di kedua sisi.

## Apa yang diperiksa API sebelum memberi akses?

Kenapa harus tulis *Bearer* kalau tokennya sudah ada? Salah satu host [menjawab sambil berseloroh](https://www.youtube.com/watch?v=3C-psD7dx9w&t=2402s), “Saya cuma menerima nasib aja kalau dokumentasi mengatakan pakai bearer, pakai bearer.”

[Bearer adalah nama skema](https://www.rfc-editor.org/rfc/rfc6750.html#section-2.1) dalam header `Authorization`. Siapa pun yang memegang bearer token bisa memakainya selama token itu masih diterima, jadi [kirim lewat TLS](https://www.rfc-editor.org/rfc/rfc6750.html#section-5.3) dan jaga seperti kredensial.

Waktu membahas verifikasi di [41:40](https://www.youtube.com/watch?v=3C-psD7dx9w&t=2500s), mereka sampai bercanda soal ijazah yang harus dilegalisir pakai stempel basah. Buat JWT, kamu bisa pakai [fungsi `verify` dari library](https://www.youtube.com/watch?v=3C-psD7dx9w&t=3514s), seperti yang disarankan di episode. Tetap tentukan apa yang harus diperiksa:

- Cocokkan [algoritme yang diizinkan dan kunci verifikasi](https://www.rfc-editor.org/rfc/rfc8725.html#section-3.1) dengan konfigurasi API.
- Cek penerbit (`iss`) dan penerima (`aud`), dua hal yang dibedakan lewat contoh Auth0 di [54:08](https://www.youtube.com/watch?v=3C-psD7dx9w&t=3248s). Di episode audiens sempat dikaitkan dengan izin endpoint. [`aud` menunjukkan penerima token](https://www.rfc-editor.org/rfc/rfc7519.html#section-4.1.3), sementara API tetap perlu memeriksa scope dan izin ke resource yang diminta.
- Tolak token yang sudah [melewati `exp`](https://www.rfc-editor.org/rfc/rfc7519.html#section-4.1.4). Token yang terbaca belum tentu bisa dipakai.

[OAuth 2.0](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.4) mengatur pemberian akses dan bisa memakai token JWT atau opaque. Token opaque sempat disebut *legacy* di [1:01:30](https://www.youtube.com/watch?v=3C-psD7dx9w&t=3690s). Format itu masih dipakai. [Introspeksi](https://www.rfc-editor.org/rfc/rfc7662.html#section-2.2) bisa dipakai untuk mengecek apakah token masih aktif.

Mereka juga membayangkan [dashboard yang menampilkan page view dari Google Analytics](https://www.youtube.com/watch?v=3C-psD7dx9w&t=3752s). Browser masuk ke dashboard lewat sesi yang sudah ada. Backend menyimpan [access token Google](https://developers.google.com/identity/protocols/oauth2/web-server) dan memakainya untuk mengambil data dari Google Analytics. Dua jenis akses itu bisa kamu tangani dengan cara berbeda dalam satu aplikasi. Kalau mau mundur ke cara kerja login, ada [Ngobrolin Otentikasi](/episodes/H-NPmffVrcw-ngobrolin-otentikasi-ngobrolin-web-ep20/).

## Setelah logout, kapan token berhenti berlaku?

Untuk membahas umur token, mereka membandingkan [situs bank yang minta login ulang setelah sebentar ditinggal dengan email](https://www.youtube.com/watch?v=3C-psD7dx9w&t=3870s) yang bakal bikin kesal kalau sering minta login. Access token yang umurnya pendek membatasi waktu pakai token yang bocor. [Refresh token](https://www.rfc-editor.org/rfc/rfc6749.html#section-1.5) bisa dipakai untuk minta access token baru tanpa login ulang, selama server otorisasi masih mengizinkannya.

Kalau pengguna logout, menghapus cookie di browser tidak ikut mencabut salinan token di tempat lain. Salah satu opsi di [1:08:40](https://www.youtube.com/watch?v=3C-psD7dx9w&t=4120s) adalah [denylist](https://cheatsheetseries.owasp.org/cheatsheets/JSON_Web_Token_Cheat_Sheet.html#jwt-denylist) yang dicek API sampai token kedaluwarsa. Kalau perlu langsung putus aksesnya, siap-siap menyimpan state lagi di server.

Soal rotasi kunci, ada yang [khawatir semua pengguna ikut terlempar kalau signing key diganti](https://www.youtube.com/watch?v=3C-psD7dx9w&t=4240s). Token lama masih bisa lolos selama API [menerima kunci verifikasi lama](https://www.rfc-editor.org/rfc/rfc7515.html#section-6). Begitu kunci lama ditolak, dampaknya berlaku ke semua token yang bergantung padanya.

Kalau aplikasi kamu di satu server dan logout harus langsung berlaku, mulai dari session di server. Pertimbangkan JWT bertanda tangan saat beberapa API perlu memverifikasi token sendiri. Sebelum pindah, sepakati siapa yang mengurus kunci dan bagaimana kamu mencabut akses sebelum token kedaluwarsa.
