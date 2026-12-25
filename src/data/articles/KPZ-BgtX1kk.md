## Kenapa login bisa bertahan dari satu request ke request berikutnya?

Bayangkan kamu masuk parkir dan dikasih karcis. Saat keluar, kamu cukup menunjukkan karcis tadi. Analogi [karcis parkir](https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=479s) di episode pas buat membayangkan cookie sesi: browser bawa penandanya, server pakai penanda itu untuk menemukan sesi yang benar.

Setelah login, server bisa menyimpan data sesi di server dan mengirim ID-nya lewat header [`Set-Cookie`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie). Pada request yang memenuhi aturan cookie, browser mengirim ID itu kembali lewat header [`Cookie`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cookie). Jadi kamu bisa membuka halaman berikutnya tanpa memasukkan password lagi.

Cookie sempat disebut selalu ikut di request dan response. Yang menentukan pengiriman antara lain [host, path, atribut cookie, dan konteks request](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Cookies#define_where_cookies_are_sent). Response pakai `Set-Cookie` untuk memberi instruksi penyimpanan atau perubahan. Pada `fetch()` lintas origin, [pengaturan credentials](https://fetch.spec.whatwg.org/#concept-request-credentials-mode) juga ikut menentukan. Selengkapnya ada di [Ngobrolin CORS & Browser Policy](/episodes/RZ0hw1FcdnA-ngobrolin-cors-browser-policy-ngobrolin-web/).

Kalau ingin mengecek alur login, pasang perhatian di dua tempat: `Set-Cookie` di response login dan `Cookie` di request setelahnya. Lihat juga nilai atribut di [Application → Cookies](https://developer.chrome.com/docs/devtools/application/cookies). Dari situ kamu bisa membedakan antara cookie yang gagal disimpan dan cookie yang tersimpan tapi tak ikut terkirim.

## Apa beda cookie first-party dan third-party?

Contoh [sepatu lari dari marketplace](https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=1286s) berangkat dari kejadian yang akrab: kamu baru cari sepatu, lalu iklannya muncul saat buka media sosial. Obrolannya lanjut ke aksesori bayi dan mobil. Digabung, beberapa sinyal seperti itu bisa dipakai untuk menebak minat atau keadaan seseorang, walaupun tebakannya bisa keliru. Muncul satu iklan saja belum cukup untuk tahu data apa yang dipakai.

Konteksnya yang penting. Kalau kamu membuka situs A dan halaman itu memuat iframe dari situs B, cookie milik B digunakan dalam konteks [pihak ketiga](https://developer.mozilla.org/en-US/docs/Web/Privacy/Guides/Third-party_cookies). Kalau kamu membuka B langsung, cookie B berada dalam konteks pihak pertama. Di episode pembahasannya sempat bergeser ke siapa yang menulis cookie; [skrip eksternal yang berjalan di halaman A berjalan dalam konteks A](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API#determining_storage_access_by_a_third_party), sedangkan response HTTP dari B tidak bebas menyetel `Domain` ke A.

Ada juga kabar [cookie akan dihapus dari Chrome](https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=3180s). Yang dibicarakan waktu itu adalah rencana pembatasan cookie pihak ketiga. Google [mempertahankan pengaturan yang memberi pengguna pilihan](https://privacysandbox.google.com/blog/privacy-sandbox-next-steps), dan hingga Desember 2026, [Chrome masih menyediakan pilihan izinkan atau blokir](https://support.google.com/chrome/answer/95647?hl=en). Kalau embed kamu bergantung pada cookie lintas situs, coba jalankan dengan opsi blokir aktif.

[Cookie berpartisi](https://developer.mozilla.org/en-US/docs/Web/Privacy/Guides/Privacy_sandbox/Partitioned_cookies) juga sempat muncul sebagai fitur percobaan di [58:20](https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=3500s). Atribut `Partitioned` sekarang memungkinkan cookie milik embed disimpan terpisah untuk tiap situs tingkat atas pada browser yang mendukungnya. Jadi embed yang sama bisa punya sesi berbeda di situs A dan B, tanpa menyatukan ID pengunjung kedua situs.

## Cookie sesi perlu atribut apa?

Waktu membahas [`HttpOnly` dan `document.cookie`](https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=2700s), episode menyebut cookie itu hanya dikirim lewat request server-side. Browser tetap bisa mengirim cookie `HttpOnly` pada request yang dimulai JavaScript. Yang dibatasi adalah kemampuan skrip untuk membaca cookie melalui `document.cookie`. Mulai dari atribut berikut untuk [cookie sesi](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html#cookies):

- [`HttpOnly`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie#httponly) untuk menjauhkan ID sesi dari akses langsung lewat JavaScript.
- [`Secure`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie#secure) supaya cookie dikirim lewat HTTPS pada situs produksi.
- [`SameSite`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie#samesitesamesite-value) sesuai alur navigasi. `Strict` membatasi pengiriman ke konteks same-site. `Lax` juga mengizinkan navigasi lintas situs tertentu, misalnya membuka link dengan GET. `None` mengizinkan konteks lintas situs dan mensyaratkan `Secure`, tetapi kebijakan browser masih bisa memblokir cookie itu.

Pembahasan [`Lax` dan `Strict`](https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=3122s) sempat menebak bedanya ada pada akses subdomain. Dua subdomain dengan skema dan domain terdaftar yang sama bisa [same-site meskipun beda origin](https://html.spec.whatwg.org/multipage/browsers.html#same-site). Pakai [perlindungan CSRF untuk request yang mengubah data](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html#samesite-cookie-attribute), dengan `SameSite` sebagai lapisan tambahan. Untuk memilih apa yang dibawa sebagai kredensial sesi, lanjut ke [Ngobrolin JWT](/episodes/3C-psD7dx9w-ngobrolin-jwt-ngobrolin-web/).

## Kenapa banner consent saja belum cukup?

Saat membuka [pengaturan cookie The Guardian](https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=2082s), mereka menolak semua opsi yang ditawarkan lalu masih bisa membaca situs. Lewat footer mereka [menemukan lagi pengaturannya](https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=2128s). Buat developer, itu contoh dua alur yang layak diuji: pengguna menolak saat pertama datang, lalu pengguna mengubah pilihan setelahnya.

Salah satu host bilang [lebih dari sebulan](https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=4191s) habis untuk pekerjaan consent, termasuk memetakan cookie yang dikirim situs lama. Saat [menceritakan prosesnya](https://www.youtube.com/watch?v=KPZ-BgtX1kk&t=1800s), dia menemukan tag analitik dan iklan masuk lewat beberapa jalur, termasuk tag manager. Tombol penolakan baru berguna kalau pilihan itu benar-benar sampai ke kode yang menjalankan tag.

Episode menyebut semua ini sebagai GDPR. Di UE, [aturan penyimpanan atau akses pada perangkat datang dari ePrivacy](https://www.edpb.europa.eu/system/files/documents/2023-01/edpb_20230118_report_cookie_banner_taskforce_en.pdf#page=4), dengan pengecualian seperti yang benar-benar diperlukan untuk layanan yang diminta. GDPR mengatur pemrosesan data pribadi dan syarat persetujuan yang sah. Obrolan juga sempat ragu soal Indonesia, yang sudah punya [UU Pelindungan Data Pribadi sejak 2022](https://peraturan.bpk.go.id/Details/229798/uu-no-27-tahun-2022).

Mulai dari inventaris: cookie apa yang muncul, siapa yang menyetel, dan buat apa. Uji login dan tindakan penting, lalu buka situs dengan profil bersih dan periksa request sebelum memilih, setelah menolak, dan setelah mengubah pilihan. Kerjakan alurnya dulu, baru rapikan tampilan bannernya.
