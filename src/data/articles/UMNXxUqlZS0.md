## Akun sah belum tentu boleh semuanya

Definisi yang dipakai di episode [gampang diingat](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=1051s): otentikasi bertanya siapa kamu, otorisasi bertanya kamu boleh ngapain saja. Mereka langsung menambahkan satu hal. Semua orang bisa mengaku-ngaku, jadi otentikasi juga harus memeriksa apakah pengakuannya benar. Cara memeriksanya dibahas di [Ngobrolin Otentikasi](/episodes/H-NPmffVrcw-ngobrolin-otentikasi-ngobrolin-web-ep20/).

Sebelum masuk topik, salah satu host cerita soal [melirik harga Mac Studio, lalu melirik istri](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=345s). Cukup lewat tatapan, dia batal beli. Yang lain langsung menyebutnya *unauthorized*. Kalau diterjemahkan ke HTTP, kasus itu lebih cocok dijawab dengan 403. Status [401 Unauthorized](https://www.rfc-editor.org/rfc/rfc9110.html#name-401-unauthorized) dipakai saat kredensialnya tidak ada atau tidak valid. [403 Forbidden](https://www.rfc-editor.org/rfc/rfc9110.html#name-403-forbidden) berarti server paham permintaannya, tapi menolak menjalankannya. Istrinya jelas kenal siapa yang minta.

## Mulai dari role kalau aturannya sama untuk satu kelompok

[Role-Based Access Control (RBAC)](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=1133s) menempelkan izin ke peran, lalu pengguna diberi peran itu. Di episode, model ini disebut yang paling lazim dan paling sering mereka buat sendiri. Contohnya WordPress: administrator bisa mengurus semuanya, sementara subscriber cuma bisa membaca. Peran yang bisa menulis tapi [tidak bisa menerbitkan](https://wordpress.org/documentation/article/roles-and-capabilities/#contributor) namanya contributor.

Izin yang menempel ke peran bisa dipecah kecil-kecil. Mereka mencontohkan [menghapus artikel sendiri dan menghapus artikel orang lain](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=1357s) sebagai dua izin berbeda. Di episode potongan izin ini dibahas sebagai ACL. WordPress sendiri menyebutnya [capability](https://wordpress.org/documentation/article/roles-and-capabilities/#capabilities), misalnya `publish_posts` dan `delete_others_posts`. Dengan izin sekecil itu, kodemu bisa bertanya "boleh menerbitkan?" tanpa perlu hafal nama semua peran.

[Access Control List (ACL)](https://csrc.nist.gov/glossary/term/access_control_list) biasanya berarti daftar siapa saja yang boleh mengakses satu objek, lengkap dengan hak masing-masing. Ini pas dengan kemungkinan lain yang disebut di episode: [izin diberikan langsung ke pengguna tanpa lewat role](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=1497s). Keduanya juga bisa digabung.

Contoh ACL mereka adalah [bucket S3](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=1412s). Fiturnya masih ada, tapi [AWS sekarang mematikan ACL secara bawaan di bucket baru](https://docs.aws.amazon.com/AmazonS3/latest/userguide/about-object-ownership.html) dan menyarankan akses diatur lewat policy untuk sebagian besar kebutuhan.

## Kalau jawabannya tergantung kondisi

Bagian ini sempat bikin bingung sampai ketemu satu kalimat kunci: [akses diberikan kalau kondisinya benar](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=1819s). Itulah Attribute-Based Access Control (ABAC). [Kondisinya bisa memakai atribut](https://csrc.nist.gov/glossary/term/attribute_based_access_control) pengguna, objek, dan lingkungan, misalnya jam akses.

Contoh yang mereka pakai enak dibayangkan. Orang dari departemen finance [boleh mengedit entri keuangan, tapi tidak boleh menyentuh dokumen strategi](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=1872s). Login [hanya boleh di jam kantor](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=1985s). Ada juga izin edit untuk Ivan yang [cuma berlaku dua hari](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=1767s). Kalau semua ini dipaksakan jadi role, kamu bakal punya role seperti "finance-jam-kantor-dua-hari".

Mereka membayangkan aturan ABAC ditulis langsung di kode karena susah disimpan di tabel. Bisa begitu, tapi aturannya juga bisa disimpan sebagai data. [Policy di AWS IAM](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_examples_aws-dates.html), misalnya, menulis batas waktu akses dalam JSON.

## Kalau pertanyaannya "siapa terhadap dokumen ini?"

Relationship-Based Access Control (ReBAC) baru terasa jelas setelah mereka [membandingkannya dengan Google Drive](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=2160s). Kamu bisa jadi owner di satu dokumen dan cuma viewer di dokumen lain. Dua orang dengan role dan departemen yang sama pun [bisa punya akses berbeda](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=2680s), karena salah satunya diundang ke satu file. Google memakai [Zanzibar](https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/) untuk kebutuhan seperti ini di Drive, Calendar, YouTube, dan layanan lain.

Cara menyimpannya bisa sederhana. Di [contoh skema mereka](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=3335s), satu tabel mencatat Alice sebagai owner dokumen budget dan Bob sebagai viewer. Saat Alice mau memberi Bob akses edit, cukup [ubah barisnya di tabel relasi](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=3424s). Data pengguna, role, dan dokumennya tidak ikut berubah.

Relasi juga bisa diwariskan. Folder yang dibagikan [memberi akses ke isi di dalamnya](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=2290s), dan [Google Drive memang bekerja begitu](https://support.google.com/drive/answer/7166529).

Ada satu kesimpulan yang perlu diperbarui. Menurut mereka, ReBAC [tidak bisa memberi akses dua hari saja](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=2751s), jadi relasinya harus dicabut manual. Di tabel buatan sendiri, kamu memang perlu menambah kolom kedaluwarsa dan memeriksanya. Beberapa sistem sudah menyediakannya: [SpiceDB punya relasi yang bisa kedaluwarsa](https://authzed.com/docs/spicedb/concepts/expiring-relationships), dan [OpenFGA bisa menambahkan syarat waktu pada relasi](https://openfga.dev/docs/modeling/conditions).

Untuk relasi berlapis seperti [mutual friend atau koneksi tingkat dua](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=2982s), saran di episode adalah graph database seperti Neo4j. Kalau baru butuh owner, editor, dan viewer, satu tabel di database yang sudah kamu pakai cukup untuk mulai. PostgreSQL juga bisa menelusuri relasi bertingkat lewat [query rekursif](https://www.postgresql.org/docs/current/queries-with.html#QUERIES-WITH-RECURSIVE).

## Cek izinnya di mana?

Ada penonton yang bertanya soal [middleware, policy, dan gate di Laravel](https://www.youtube.com/watch?v=UMNXxUqlZS0&t=3497s). Pertanyaan itu belum terjawab tuntas karena proyek Laravel yang mereka ceritakan cuma memakai middleware. Dokumentasi Laravel menyarankan [gate untuk aksi yang tidak terkait model](https://github.com/laravel/docs/blob/13.x/authorization.md#introduction), misalnya membuka dashboard admin, dan policy untuk aksi pada model tertentu, misalnya mengedit artikel ini. Middleware bisa menjalankan pemeriksaan itu sebelum request sampai ke controller.

Apa pun framework-nya, sembunyikan tombol edit demi kenyamanan pengguna, lalu tetap [periksa izinnya di server](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#verify-that-authorization-checks-are-performed-in-the-right-location) pada [setiap request](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#validate-the-permissions-on-every-request). Kalau tidak ada aturan yang cocok, [tolak](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#deny-by-default).

## Jadi, mulai dari model yang mana?

RBAC paling mudah dipahami dan cukup untuk banyak panel admin. OWASP justru [lebih menyarankan ABAC dan ReBAC](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html#prefer-attribute-and-relationship-based-access-control-over-rbac) untuk pengembangan aplikasi, terutama saat role mulai menumpuk atau aksesnya beda untuk tiap objek. Coba tulis tiga aturan akses di aplikasimu:

- "Editor boleh menerbitkan artikel." Pakai role.
- "Finance boleh mengedit dokumen finance di jam kantor." Pakai atribut.
- "Bob boleh melihat dokumen yang dibagikan Alice." Pakai relasi.

Kalau ketiganya muncul, kamu bisa menggabungkannya. Role mengatur menu admin, relasi mengatur dokumen yang dibagikan, dan kondisi waktu cuma dipasang di tempat yang memang butuh.
