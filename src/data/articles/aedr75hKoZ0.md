## Koneksinya tidak selesai setelah server menjawab

Di HTTP biasa, browser meminta, server menjawab, lalu server diam sampai ada request berikutnya. Salah satu host mengaku [butuh mengubah cara berpikir](https://www.youtube.com/watch?v=aedr75hKoZ0&t=465s) waktu pertama belajar WebSocket: datanya sudah sampai, kok koneksinya masih terbuka?

Contoh yang membantu adalah [tugas kuliah membuat aplikasi chat dengan C#](https://www.youtube.com/watch?v=aedr75hKoZ0&t=507s). Komputer 1 dan 2 tersambung ke server yang sama, jadi masing-masing tahu siapa yang online. Saat komputer 1 menulis "hello", server meneruskannya ke komputer 2 atau ke semua yang tersambung. Itu socket di aplikasi desktop. WebSocket membawa pola serupa ke browser.

Awalnya tetap lewat HTTP. Di HTTP/1.1, browser [mengirim permintaan upgrade](https://www.youtube.com/watch?v=aedr75hKoZ0&t=1040s), server menjawab status 101, lalu [keduanya bertukar pesan di koneksi TCP itu](https://www.rfc-editor.org/rfc/rfc6455.html#section-1.2). Pakai alamat `wss://` di produksi supaya koneksinya terenkripsi, seperti HTTPS.

## Kapan polling atau SSE lebih pas?

Dua contoh dari episode tidak memakai WebSocket sama sekali:

- **Progress restore database.** Browser cukup [bertanya setiap dua detik](https://www.youtube.com/watch?v=aedr75hKoZ0&t=1649s) sudah sampai berapa persen. Prosesnya punya akhir, dan telat dua detik tidak jadi soal.
- **Live score.** Salah satu host memakai [Server-Sent Events](https://www.youtube.com/watch?v=aedr75hKoZ0&t=1973s) (SSE) karena server yang tersedia tidak mendukung WebSocket. Penonton juga cuma menerima skor.

Istilahnya sempat tertukar di episode, jadi begini bedanya. Polling mengirim request baru berkali-kali. SSE memakai [satu respons HTTP yang dibiarkan terbuka](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events), lalu server mengirim event kapan saja. SSE sempat disebut bisa dua arah, kemudian [dikoreksi waktu mereka membaca contohnya](https://www.youtube.com/watch?v=aedr75hKoZ0&t=4721s). Kalau pengguna perlu mengirim sesuatu, pakai request HTTP terpisah.

Ada dua jebakan SSE. Lewat HTTP/1.1, browser membatasi [enam koneksi per domain untuk semua tab](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events/Using_server-sent_events), jadi pakai HTTP/2. Proxy juga bisa menahan event sampai terkumpul, seperti [bug yang dibahas di episode](https://www.youtube.com/watch?v=aedr75hKoZ0&t=4784s). Di Nginx, matikan [`proxy_buffering`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_buffering) untuk jalur itu.

## Apa yang harus kamu urus sendiri?

**Sambung ulang.** Di episode, WebSocket disebut [otomatis menyambung lagi kalau putus](https://www.youtube.com/watch?v=aedr75hKoZ0&t=1565s). Yang bisa begitu adalah `EventSource` milik SSE dan [Socket.IO](https://socket.io/docs/v4/#automatic-reconnection). Kalau memakai `WebSocket` bawaan browser, tangkap [event `close`](https://developer.mozilla.org/en-US/docs/Web/API/WebSocket/close_event) lalu buat koneksi baru, dengan [jeda yang makin panjang](https://www.rfc-editor.org/rfc/rfc6455.html#section-7.2.3) setiap kali gagal. Kalau pesan yang terlewat penting, siapkan cara mengambilnya dari server.

**Koneksi mati.** Server bisa [mengirim ping dan menutup koneksi yang tidak membalas](https://www.youtube.com/watch?v=aedr75hKoZ0&t=4404s). Ping dari server juga berguna di belakang Nginx, yang secara bawaan [menutup koneksi kalau server tidak mengirim apa-apa selama 60 detik](https://nginx.org/en/docs/http/websocket.html).

**Jumlah koneksi.** Sejuta pengguna online berarti [sejuta koneksi yang harus dijaga](https://www.youtube.com/watch?v=aedr75hKoZ0&t=1100s). Begitu servernya lebih dari satu, pesan dari pengguna di server A harus sampai ke pengguna di server B. Socket.IO memakai [adapter, misalnya Redis](https://socket.io/docs/v4/using-multiple-nodes/), untuk urusan ini.

**Hosting.** Mereka menyarankan [cek dulu dukungan WebSocket di hosting](https://www.youtube.com/watch?v=aedr75hKoZ0&t=5146s), dengan SSE sebagai cadangan. Komentar bahwa [CDN secara bawaan tidak bisa streaming](https://www.youtube.com/watch?v=aedr75hKoZ0&t=320s) jangan dipukul rata. [CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/distribution-working-with.websockets.html), misalnya, mendukung WebSocket.

## Socket.IO, ws, atau API bawaan?

Di browser, API bawaannya sudah cukup untuk mulai. Untuk server Node.js, salah satu host paling sering [memakai `ws`](https://www.youtube.com/watch?v=aedr75hKoZ0&t=2542s). WebSocket yang waktu itu baru muncul di Node.js 22 dan [masih bikin bingung](https://www.youtube.com/watch?v=aedr75hKoZ0&t=2361s) adalah [klien](https://nodejs.org/learn/getting-started/websocket), jadi kamu tetap butuh library untuk membuat servernya.

Pilih Socket.IO kalau kamu mau sambung ulang otomatis dan [cadangan long polling](https://www.youtube.com/watch?v=aedr75hKoZ0&t=2101s). Ingat, [Socket.IO bukan WebSocket polos](https://socket.io/docs/v4/#what-socketio-is-not), jadi klien dan servernya harus sama-sama Socket.IO. Salah satu host belajar dari library ini dulu dan [lama tidak sadar ada WebSocket di bawahnya](https://www.youtube.com/watch?v=aedr75hKoZ0&t=1441s). Coba API polosnya sekali supaya kamu tahu bagian mana yang dikerjakan library.

Untuk Laravel, [Reverb yang disebut di episode](https://www.youtube.com/watch?v=aedr75hKoZ0&t=1381s) adalah [server WebSocket-nya](https://github.com/laravel/reverb). Jangan tertukar dengan Livewire. Di awal obrolan Livewire [digambarkan mengirim perubahan lewat WebSocket](https://www.youtube.com/watch?v=aedr75hKoZ0&t=1200s), padahal biasanya ia memakai [request AJAX](https://livewire.laravel.com/docs/4.x/hydration).

## WebTransport sudah layak dilirik?

Saat episode ini direkam, WebTransport [belum didukung Safari](https://www.youtube.com/watch?v=aedr75hKoZ0&t=3361s). Sejak [Maret 2026](https://developer.mozilla.org/en-US/docs/Web/API/WebTransport), dukungannya ada di versi terbaru browser utama. WebTransport berjalan di atas HTTP/3 dan bisa mengirim [stream yang terjamin sampai atau datagram yang boleh hilang](https://developer.mozilla.org/en-US/docs/Web/API/WebTransport_API). Posisi pemain game yang terus diperbarui cocok untuk datagram. Chat tetap butuh pengiriman yang terjamin.

Untuk fitur pertama, tulis dulu siapa yang mengirim data dan seberapa sering. Kalau hanya server, coba SSE. Kalau dua sisi sama-sama aktif, pakai WebSocket, lalu matikan Wi-Fi di tengah percakapan dan lihat apa yang terjadi. Kebutuhanmu video call? Lanjut ke [Ngobrolin Koneksi Real-Time](/episodes/lb6jvnmDM6I-ngobrolin-koneksi-real-time-ngobrolin-web/) yang membahas WebRTC.
