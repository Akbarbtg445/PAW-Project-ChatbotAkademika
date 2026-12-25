# Laporan Implementasi Integrasi Telegram Bot pada Aplikasi Web (Pertemuan 14)

## 1. Identitas

- **Project:** Chatbot Akademika (`PAW-Project-ChatbotAkademika`)
- **Tautan Repositori:** https://github.com/Akbarbtg445/PAW-Project-ChatbotAkademika
- **Tanggal Implementasi:** 25 Desember 2026
- **Library Telegram:** `node-telegram-bot-api` (Mode **Long Polling** dengan *singleton guard* dan *graceful shutdown*)
- **Anggota Kelompok:**

| No | Nama Lengkap | NIM |
| :---: | :--- | :---: |
| 1 | M. Ridho Akbar | `20240140142` |
| 2 | Muhammad Fawwaz Naufal Dzulfikar | `20240140122` |
| 3 | Argy Tata Maulana | `20240140128` |
| 4 | Narendra Nabil Putra Wardana | `20240140149` |
| 5 | Risma Mutia Dewi | `20240140135` |
| 6 | Dimas Prastyo Aditama | `20240140114` |
| 7 | M. Wafa Rozanu | `20240140115` |

---

## 2. Pembuatan Telegram Bot (BotFather)

Bot Telegram dibuat melalui layanan resmi **@BotFather** untuk menjadi media notifikasi dan kontrol administratif aplikasi web **Chatbot Akademika**.

### Langkah Pembuatan Bot
1. Membuka aplikasi Telegram dan mencari akun resmi **@BotFather**.
2. Mengirimkan perintah `/newbot`.
3. Menentukan nama tampilan bot (misal: `Chatbot Akademika Admin Bot`) dan username bot yang berakhiran `bot`.
4. Menyimpan **HTTP API Token** yang diberikan oleh BotFather ke dalam file `.env` (tidak diunggah ke GitHub).
5. Membuka chat bot yang telah dibuat dan mengirim pesan awal `/start` agar bot mengenali percakapan.
6. Mendapatkan **Telegram Chat ID** admin (dapat langsung terlihat pada balasan `/start` dari bot atau melalui `@userinfobot`) dan menyimpannya pada variabel `TELEGRAM_CHAT_ID` di `.env`.

### Bukti Screenshot Pembuatan Bot
> *[Tambahkan screenshot pembuatan bot di @BotFather (sensor bagian token!) ke `tugas/images/week14-01-botfather.png`]*

![Pembuatan Bot via BotFather](images/week14-01-botfather.png)

---

## 3. Konfigurasi Environment & Keamanan Kredensial

Konfigurasi kredensial Telegram disimpan secara terpisah pada file `.env` (yang terdaftar di `.gitignore`) dan terdokumentasi dengan nilai *placeholder* pada `.env.example`:

```env
# Konfigurasi Telegram Bot (Week 14)
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

### Penjelasan Konfigurasi & Keamanan
- **`TELEGRAM_BOT_TOKEN`**: Token rahasia dari `@BotFather` yang hanya dibaca di sisi backend melalui `config/telegram.js`.
- **`TELEGRAM_CHAT_ID`**: Chat ID akun Telegram admin tujuan notifikasi otomatis sekaligus *whitelist* otorisasi command administratif (mendukung lebih dari satu admin dipisahkan koma).
- **Perlindungan Kebocoran Kredensial:**
  - File `.env` masuk `.gitignore` sehingga token tidak pernah ter-commit ke GitHub.
  - Fungsi `maskTelegramToken()` pada `services/telegram.service.js` dan `bot/bot.js` otomatis menyensor pola token (`bot[REDACTED_TOKEN]`) jika terjadi error jaringan/API pada log terminal.
- **Mekanisme Long Polling (`config/telegram.js` & `bot/bot.js`):**
  - Instance `TelegramBot` dibuat dengan `{ polling: { autoStart: false } }` sehingga polling tidak berjalan saat proses *automated test* (`NODE_ENV=test`).
  - Fungsi `startBot()` dilengkapi *singleton guard* (`isBotStarted`) agar hanya terdapat **satu proses polling aktif** untuk satu token (mencegah `409 Conflict`).
  - `app.js` memasang *graceful shutdown* (`SIGINT`/`SIGTERM`) yang memanggil `stopBot()` sebelum keluar agar koneksi polling ditutup dengan bersih.

---

## 4. Arsitektur Integrasi & Prinsip DRY (*Don't Repeat Yourself*)

Agar logika bisnis tidak terduplikasi antara halaman web dan Telegram Bot, seluruh operasi data FAQ dipusatkan pada **Shared Service Layer**:

```text
PAW-Project-ChatbotAkademika/
├── config/
│   └── telegram.js               # Inisialisasi singleton TelegramBot & pembacaan .env
├── services/
│   ├── faq.service.js            # SHARED SERVICE (DRY): CRUD, search, validasi, format teks, & trigger notif
│   └── telegram.service.js       # Pengiriman pesan aman, otorisasi admin, & format notifikasi FAQ
├── bot/
│   ├── bot.js                    # Runner Long Polling singleton, registrasi handler, & graceful stop
│   └── handlers/
│       ├── start.handler.js      # Command /start & /help (info admin vs non-admin + tampil Chat ID)
│       ├── faq.handler.js        # Command admin: /faq, /cari, /tambah, /hapus (reuse faq.service.js)
│       └── status.handler.js     # Command admin: /status (kesehatan server, PostgreSQL, FAQ, AIML, Gemini)
├── routes/
│   └── telegram.routes.js        # Endpoint Webhook opsional (nonaktif secara default karena pakai Long Polling)
└── controllers/
    ├── apiController.js          # Memanggil faqService (otomatis memicu notifikasi Telegram setelah sukses DB)
    └── viewController.js         # Memanggil faqService untuk render halaman web Beranda & Dashboard Admin
```

### Penerapan Prinsip DRY
Fungsi pada `services/faq.service.js` (`getAllFaqs`, `createFaq`, `updateFaq`, `deleteFaq`, `getFaqSummary`, `validateAndSanitizeFaqPayload`, `formatFaqListText`) dipakai bersama oleh:
1. **REST API** (`controllers/apiController.js` → `/api/faq`)
2. **Halaman Web EJS** (`controllers/viewController.js` → `/` dan `/admin`)
3. **Telegram Bot Commands** (`bot/handlers/faq.handler.js` & `bot/handlers/status.handler.js`)

---

## 5. Notifikasi Otomatis Proses Bisnis Web

### Skenario Proses Bisnis
Pada aplikasi **Chatbot Akademika**, proses bisnis yang menghasilkan perubahan data adalah **Manajemen Basis Pengetahuan FAQ Akademik** melalui Dashboard Admin (`/admin`) maupun REST API (`/api/faq`):
- **Tambah FAQ Baru (`POST /api/faq`)** → Mengirim notifikasi `FAQ AKADEMIK BARU DITAMBAHKAN`
- **Perbarui FAQ (`PUT /api/faq/:id`)** → Mengirim notifikasi `FAQ AKADEMIK DIPERBARUI`
- **Hapus FAQ (`DELETE /api/faq/:id`)** → Mengirim notifikasi `FAQ AKADEMIK DIHAPUS`

Notifikasi dipicu dari dalam `services/faq.service.js` **hanya setelah** operasi database PostgreSQL (Sequelize) berhasil dieksekusi, dan dibungkus `try/catch` pada `services/telegram.service.js` agar apabila jaringan atau API Telegram mengalami kegagalan, **proses bisnis pada web tetap berjalan dan mengembalikan status sukses (`201`/`200`)**.

### Format Notifikasi yang Dikirim ke Telegram Admin
```text
FAQ AKADEMIK BARU DITAMBAHKAN

ID FAQ: #12
Kategori: KRS
Pertanyaan: Kapan batas revisi KRS?
Jawaban: Batas revisi KRS dilakukan pada minggu kedua perkuliahan melalui portal SIAKAD.
Sumber: Aplikasi Web (Admin Dashboard / REST API)
Waktu: 25/12/2026 20:30:00

Status: Berhasil disimpan ke PostgreSQL
```

### Bukti Screenshot Proses Bisnis Web & Notifikasi Telegram
> *[Tambahkan screenshot aksi CRUD FAQ di Dashboard Admin Web ke `tugas/images/week14-02-web-faq-crud.png` dan notifikasi yang masuk di Telegram ke `tugas/images/week14-03-telegram-notif.png`]*

| Proses Bisnis di Web (`/admin`) | Notifikasi Otomatis Masuk di Telegram Admin |
|---|---|
| ![Proses Bisnis Web](images/week14-02-web-faq-crud.png) | ![Notifikasi Telegram](images/week14-03-telegram-notif.png) |

---

## 6. Implementasi Bot Command & Otorisasi Admin

| Command | Akses | Sumber Data / Service | Fungsi |
| :--- | :---: | :--- | :--- |
| `/start` / `/help` | Publik (Respon dibedakan Admin vs Non-Admin) | `config/appConfig.js`, `telegramService` | Menampilkan daftar perintah untuk admin, atau pesan informasi + Chat ID untuk pengguna non-admin. |
| `/faq` | **Admin Only** | `faqService.getAllFaqs()` & `formatFaqListText()` | Mengambil seluruh daftar FAQ akademik dan ringkasan per kategori langsung dari PostgreSQL. |
| `/cari <kata_kunci>` | **Admin Only** | `faqService.getAllFaqs(keyword)` | Mencari FAQ akademik secara aman (*parameterized query* `Op.iLike`) dari PostgreSQL. |
| `/status` | **Admin Only** | `sequelize.authenticate()`, `faqService`, `aimlService`, `geminiConfig` | Mengecek status server, koneksi PostgreSQL, total FAQ aktif, jumlah pola AIML, memori, uptime, dan model Gemini. |
| `/tambah <kategori> \| <pertanyaan> \| <jawaban>` | **Admin Only** | `faqService.validateAndSanitizeFaqPayload()` & `createFaq()` | Memvalidasi, membersihkan input (sanitasi XSS), dan menambahkan FAQ baru langsung dari Telegram ke PostgreSQL. |
| `/hapus <id>` | **Admin Only** | `faqService.deleteFaq()` | Menghapus data FAQ berdasarkan ID dari PostgreSQL langsung melalui Telegram. |

### Pembatasan Akses Admin
Seluruh command administratif (`/faq`, `/cari`, `/status`, `/tambah`, `/hapus`) diverifikasi menggunakan `telegramService.isAdminChat(msg.chat.id)` terhadap `TELEGRAM_CHAT_ID`. Jika pengguna di luar admin mencoba mengeksekusi perintah tersebut, bot menolak permintaan secara sopan dan **tidak** mengakses atau memodifikasi database.

### Bukti Screenshot Bot Command & Respons Bot
> *[Tambahkan screenshot eksekusi command `/start`, `/faq`, `/cari`, `/status` di Telegram ke `tugas/images/week14-04-bot-commands.png`]*

![Eksekusi Bot Command di Telegram](images/week14-04-bot-commands.png)

---

## 7. Pengujian Integrasi

### A. Ringkasan Pengujian Otomatis (`npm test` — Vitest + Supertest)
Seluruh alur integrasi telah diuji otomatis melalui 3 suite test baru (`tests/unit/services/telegram.service.test.js`, `tests/unit/services/faq.service.test.js`, dan `tests/integration/telegram.test.js`) bersama seluruh 16 suite test proyek sebelumnya:

- **Total Test Suites:** `19 passed (19)`
- **Total Test Cases:** `133 passed (133)`

### B. Tabel Skenario Pengujian Integrasi

| No | Skenario Pengujian | Metode | Hasil yang Diharapkan | Status |
| :---: | :--- | :--- | :--- | :---: |
| 1 | Jalankan web Express + Telegram Bot (Long Polling) | `npm run dev` & `tests/integration/telegram.test.js` | Server web dan 1 proses polling bot aktif bersamaan tanpa konflik; guard singleton menolak polling ganda. | **Lulus** |
| 2 | Tambah, Ubah, Hapus FAQ lewat Web / REST API (`/api/faq`) | Dashboard `/admin` & Supertest | Operasi database sukses (`201`/`200`) dan notifikasi Telegram berisi detail ID, kategori, pertanyaan, & status terkirim ke admin. | **Lulus** |
| 3 | Input FAQ invalid pada Web (`400 Bad Request`) | Supertest `POST /api/faq` | Validasi menolak payload invalid dan **tidak** mengirim notifikasi Telegram palsu. | **Lulus** |
| 4 | Eksekusi command `/start`, `/faq`, `/cari`, `/status`, `/tambah`, `/hapus` oleh Admin | Telegram & Integration Test | Bot merespons cepat menggunakan data real dari PostgreSQL melalui shared `faqService` (DRY). | **Lulus** |
| 5 | Eksekusi command administratif oleh Non-Admin | Telegram & Integration Test | Bot mengembalikan pesan *"Akses ditolak"* dan database tidak termodifikasi. | **Lulus** |
| 6 | Simulasi kegagalan pengiriman notifikasi Telegram (API error / token kosong / jaringan terputus) | Integration Test (`mockRejectedValue`) | Proses CRUD pada web **tetap berhasil (`201`/`200`)**, data tetap tersimpan di PostgreSQL, error tercatat aman tanpa membocorkan token. | **Lulus** |

### C. Analisis Kendala & Solusi
1. **Konflik Polling Ganda (`409 Conflict`) saat Restart / Automated Test:**
   - *Kendala:* Jika `TelegramBot` langsung mengaktifkan `polling: true` pada saat file di-`require`, menjalankan Vitest atau restart Nodemon dapat memicu dua proses polling bersamaan pada satu token.
   - *Solusi:* Menggunakan `polling: { autoStart: false }` di `config/telegram.js`, memulai polling secara eksplisit lewat singleton `startBot()` hanya pada entry point `app.js` (`if (require.main === module)`), serta memanggil `stopBot()` pada sinyal `SIGINT`/`SIGTERM`.
2. **Ketergantungan Proses Bisnis Web terhadap Jaringan Eksternal Telegram:**
   - *Kendala:* Apabila API Telegram lambat atau gagal merespons, transaksi CRUD di web bisa ikut gagal jika error tidak ditangani.
   - *Solusi:* Membungkus `bot.sendMessage()` dengan `try/catch` di `services/telegram.service.js` dan selalu memanggil notifikasi **setelah** query database berhasil, sehingga kegagalan notifikasi bersifat *non-blocking / graceful*.

---

## 8. Kesimpulan

Integrasi Telegram Bot pada **Chatbot Akademika** telah berhasil diimplementasikan secara modular menggunakan mode **Long Polling**, *shared service layer* sesuai prinsip **DRY** (`services/faq.service.js`), notifikasi otomatis yang tahan terhadap kegagalan API eksternal (*fault-tolerant*), serta pembatasan akses admin pada command administratif (`/faq`, `/cari`, `/status`, `/tambah`, `/hapus`). Seluruh 133 pengujian otomatis (unit & integrasi) berjalan lulus tanpa regresi.
