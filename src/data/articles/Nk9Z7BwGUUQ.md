## Kenapa di Postman bisa, di browser tidak?

Pengalaman pertama salah satu host dengan CORS mungkin mirip punyamu. Dia mencari di Stack Overflow, dapat header yang harus ditambahkan, lalu [menaruhnya di request](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=370s). Mau dicoba sampai ganti presiden berapa kali pun tidak bakal beres, katanya, karena izinnya harus datang dari respons server.

Browser menganggap dua alamat berbeda origin kalau [skema, host, atau port-nya berbeda](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy#definition_of_an_origin). Artinya `localhost:3000` dan [`localhost:3002`](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=543s) sudah beda, begitu juga `example.com` dan `api.example.com`. JavaScript di satu origin tidak boleh membaca respons origin lain, kecuali server mengizinkannya lewat [CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS).

[Postman, Insomnia, dan curl tidak kena](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=1146s) karena aturan ini diterapkan browser. Itu juga sebabnya tab Network bisa menunjukkan [status 200 sementara datanya tidak bisa dibaca](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=947s). Server sudah menjawab, browser yang menahan isinya. Baca pesan di console, karena [detailnya tidak diberikan ke JavaScript](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS).

## Header apa yang dikirim server?

Pilih sesuai siapa yang boleh membaca datanya:

- **Data publik:** kirim `Access-Control-Allow-Origin: *`. Salah satu host biasa [menaruhnya di Nginx](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=968s) biar tidak pusing.
- **Satu frontend:** isi dengan origin lengkap, misalnya `https://app.example.com`.
- **Beberapa frontend:** cocokkan header `Origin` dengan daftar yang kamu izinkan, lalu kirim balik satu origin yang cocok bersama [`Vary: Origin`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Allow-Origin).

Soal beberapa origin, obrolannya sempat menebak bisa dipisah spasi atau koma. [Contoh PHP yang mereka buka](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=2626s) menunjukkan cara yang benar: cek daftarnya di server, lalu kirim satu origin yang cocok. Mengirim header yang sama berkali-kali juga tidak bisa. Di Express, mereka menyarankan [pakai library `cors`](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=2681s) daripada menulis pengecekannya sendiri. Library itu bisa [menerima fungsi untuk memeriksa origin](https://expressjs.com/en/resources/middleware/cors/).

Kalau API lintas origin butuh cookie, pakai `credentials: 'include'` di `fetch`. Untuk request seperti ini tanda bintang ditolak, jadi server harus menyebut [origin yang persis dan mengirim `Access-Control-Allow-Credentials: true`](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS#requests_with_credentials). Cookie-nya tetap ikut aturan browser, termasuk `SameSite`.

## Kenapa muncul request OPTIONS?

Sekali klik, tapi [di tab Network muncul dua request](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=1342s). Yang pertama adalah preflight: browser bertanya dulu apakah method dan header yang mau dikirim diperbolehkan. Host menyamakannya dengan orang yang [cuma mengirim "P" sebelum bertanya](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=1480s). Jawaban yang benar buat "P", menurut mereka, 204.

Salah satu host pernah tersandung di sini. Handler di function Vercel sudah ada, tapi request ditolak karena [OPTIONS-nya belum ditangani](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=1372s). Dokumentasi Vercel masih meminta [route kamu menjawab OPTIONS dengan status 2xx](https://vercel.com/docs/headers#configuring-cors-headers).

Preflight tidak ditentukan oleh GET atau POST saja. POST dari form biasa bisa lolos tanpa preflight, sedangkan GET dengan header `Authorization` memicunya. [Daftar syaratnya ada di MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS#simple_requests). Kalau request ganda ini terasa lambat, simpan izinnya dengan `Access-Control-Max-Age`. Contoh di episode [memakai 24 jam](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=3209s), tapi [Chromium membatasinya sampai 2 jam](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Access-Control-Max-Age).

## Bagaimana kalau API-nya punya orang lain?

Kamu tidak bisa menambah header di server mereka, jadi [panggil API-nya dari server kamu](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=3402s). Browser cukup bicara dengan origin sendiri, lalu backend yang mengambil datanya. Biayanya, ada satu server lagi yang harus dirawat.

Proxy gratisan lebih cepat dicoba, tapi mereka mengingatkan [layanannya bisa hilang atau datanya bocor](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=3465s). CORS Anywhere yang dibuka di episode adalah contohnya: [demo publiknya dibatasi sejak 2021](https://github.com/Rob--W/cors-anywhere/issues/301) karena sering disalahgunakan. Jangan lewatkan token atau data pengguna ke proxy semacam ini.

Untuk kerja lokal, dev server seperti Vite punya [opsi proxy](https://vite.dev/config/server-options#server-proxy). Mereka juga mendemokan [Local Overrides di Chrome](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=4324s) dengan mengubah header respons Star Wars API sampai request-nya gagal. Fitur [override header](https://developer.chrome.com/docs/devtools/overrides#override-headers) ini, seperti ekstensi pelolos CORS, cuma mengubah browser kamu. Pengunjung situs tetap kena error.

[JSONP](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=4523s) yang dulu sering dipakai salah satu host sebaiknya ditinggalkan. Caranya memuat data [sebagai script dari origin lain](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy#cross-origin_network_access), jadi pemilik API bisa menjalankan kode apa pun di halamanmu.

## CORS tidak menggantikan keamanan API

Bagian ini perlu dibaca hati-hati. Di episode, CORS digambarkan bisa mencegah [script jahat dari kolom komentar mengirim cookie ke server penyerang](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=2247s). Padahal server penyerang bisa mengizinkan origin mana pun, dan sebagian request [tetap terkirim walaupun responsnya tidak boleh dibaca](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS#simple_requests). Kasus komentar itu XSS. [Escape teks komentar](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html#output-encoding) sebelum menampilkannya, atau sanitasi dulu kalau komentar boleh berisi HTML.

Menjelang akhir, mereka membaca bahwa [form HTML bisa mengirim request ke origin mana pun](https://www.youtube.com/watch?v=Nk9Z7BwGUUQ&t=3573s). Jadi endpoint yang mengubah data tetap butuh [perlindungan CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html). Banyak framework sudah menyediakannya.

CORS juga tidak membatasi jumlah request atau memeriksa siapa yang login. Orang masih bisa memanggil API lewat curl, jadi tetap pasang autentikasi, izin, dan rate limit.

Saat error-nya muncul lagi, mulai dari console, lalu lihat apakah yang gagal OPTIONS atau request utamanya. Kalau server itu milikmu, perbaiki header di sana. Kalau bukan, pindahkan panggilannya ke backend. Untuk CSP dan kebijakan browser lain, lanjut ke [Ngobrolin CORS & Browser Policy](/episodes/RZ0hw1FcdnA-ngobrolin-cors-browser-policy-ngobrolin-web/).
