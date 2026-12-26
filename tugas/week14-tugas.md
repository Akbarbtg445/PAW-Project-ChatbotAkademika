# Laporan Implementasi Integrasi Telegram Bot pada Aplikasi Web (Pertemuan 14)

## 1. Identitas

- **Project:** Chatbot Akademika (`PAW-Project-ChatbotAkademika`)
- **Tautan Repositori:** https://github.com/Akbarbtg445/PAW-Project-ChatbotAkademika
- **Tanggal Pengujian:** 26 Desember 2026
- **Bot Telegram:** `Chatbot Akademika Admin` (`@chatbot_akademika_paw_bot`)
- **Library Telegram:** `node-telegram-bot-api` v2.5.0 (Mode **Long Polling** dengan *singleton guard* dan *graceful shutdown*)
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

Bot Telegram dibuat melalui layanan resmi **@BotFather** untuk menjadi media notifikasi otomatis dan kontrol administratif aplikasi web **Chatbot Akademika**.

### Langkah Pembuatan Bot
1. Membuka aplikasi Telegram dan mencari akun terverifikasi **@BotFather**.
2. Mengirimkan perintah `/newbot`.
3. Menentukan nama tampilan bot: **`Chatbot Akademika Admin`**.
4. Menentukan username bot: **`@chatbot_akademika_paw_bot`**.
5. Menyimpan **HTTP API Token** dari BotFather ke file `.env` (tidak diunggah ke GitHub).
6. Membuka chat bot `@chatbot_akademika_paw_bot` dan mengirim `/start` untuk memperoleh **Telegram Chat ID** admin lalu menyimpannya ke variabel `TELEGRAM_CHAT_ID` di `.env`.

### Bukti Screenshot Pembuatan Bot (Token Disensor)
![Pembuatan Bot via BotFather](images/week14-01-botfather.png)

---

## 3. Konfigurasi Environment & Keamanan Kredensial

Konfigurasi kredensial Telegram disimpan secara terpisah pada file `.env` (terdaftar di `.gitignore`) dan terdokumentasi dengan nilai *placeholder* pada `.env.example`:

```env
# Konfigurasi Telegram Bot (Week 14)
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_CHAT_ID=your_chat_id
```

### Penjelasan Konfigurasi & Keamanan
- **`TELEGRAM_BOT_TOKEN`**: Token rahasia dari `@BotFather` yang hanya dibaca di sisi backend melalui `config/telegram.js` untuk menginisialisasi instance `Bot` (`node-telegram-bot-api` v2).
- **`TELEGRAM_CHAT_ID`**: Chat ID akun Telegram admin tujuan notifikasi otomatis sekaligus *whitelist* otorisasi command administratif (mendukung lebih dari satu admin dipisahkan koma).
- **Perlindungan Kebocoran Kredensial:**
  - File `.env` masuk `.gitignore` sehingga token bot dan kredensial rahasia tidak pernah ter-commit ke GitHub.
  - Fungsi `maskTelegramToken()` pada `services/telegram.service.js` dan `bot/bot.js` menyensor pola token (`bot[REDACTED_TOKEN]`) apabila terjadi error pada log terminal.
- **Mekanisme Long Polling (`config/telegram.js` & `bot/bot.js`):**
  - Instance `Bot` tidak memulai polling saat file di-`require`, sehingga lingkungan *automated test* (`NODE_ENV=test`) tetap bersih tanpa membuka koneksi polling.
  - Fungsi `startBot()` dilengkapi *singleton guard* (`isBotStarted`) agar hanya terdapat **satu proses polling aktif** untuk satu token (mencegah `409 Conflict`).
  - `app.js` memasang *graceful shutdown* (`SIGINT`/`SIGTERM`) yang memanggil `stopBot()` sebelum proses berakhir.

---

## 4. Arsitektur Integrasi & Prinsip DRY (*Don't Repeat Yourself*)

Agar logika bisnis tidak terduplikasi antara halaman web dan Telegram Bot, seluruh operasi data FAQ dipusatkan pada **Shared Service Layer**:

```text
PAW-Project-ChatbotAkademika/
├── config/
│   └── telegram.js               # Inisialisasi singleton Bot (node-telegram-bot-api v2) & baca .env
├── services/
│   ├── faq.service.js            # SHARED SERVICE (DRY): CRUD, search, validasi, format teks, & trigger notif
│   └── telegram.service.js       # Pengiriman pesan aman, otorisasi admin, & format notifikasi FAQ
├── bot/
│   ├── bot.js                    # Runner Long Polling singleton, middleware log, handler, & graceful stop
│   └── handlers/
│       ├── start.handler.js      # Command /start & /help (menu admin vs info non-admin + Chat ID)
│       ├── faq.handler.js        # Command admin: /faq, /cari, /tambah, /hapus (reuse faq.service.js)
│       └── status.handler.js     # Command admin: /status (server, PostgreSQL, FAQ, AIML, Gemini)
├── routes/
│   └── telegram.routes.js        # Endpoint Webhook opsional (nonaktif secara default karena pakai Long Polling)
└── controllers/
    ├── apiController.js          # Memanggil faqService (memicu notifikasi Telegram setelah sukses DB)
    └── viewController.js         # Memanggil faqService untuk render halaman Beranda & Dashboard Admin
```

### Penerapan Prinsip DRY
Fungsi pada `services/faq.service.js` (`getAllFaqs`, `createFaq`, `updateFaq`, `deleteFaq`, `getFaqSummary`, `validateAndSanitizeFaqPayload`, `formatFaqListText`) dipakai bersama oleh:
1. **REST API** (`controllers/apiController.js` → `/api/faq`)
2. **Halaman Web EJS** (`controllers/viewController.js` → `/` dan `/admin`)
3. **Telegram Bot Commands** (`bot/handlers/faq.handler.js` & `bot/handlers/status.handler.js`)

---

## 5. Notifikasi Otomatis Proses Bisnis Web

### Skenario Proses Bisnis
Proses bisnis yang diintegrasikan pada **Chatbot Akademika** adalah **Manajemen Basis Pengetahuan FAQ Akademik** melalui Dashboard Admin (`/admin`) maupun REST API (`/api/faq`):
- **Tambah FAQ Baru (`POST /api/faq`)** → Mengirim notifikasi `FAQ AKADEMIK BARU DITAMBAHKAN`
- **Perbarui FAQ (`PUT /api/faq/:id`)** → Mengirim notifikasi `FAQ AKADEMIK DIPERBARUI`
- **Hapus FAQ (`DELETE /api/faq/:id`)** → Mengirim notifikasi `FAQ AKADEMIK DIHAPUS`

Notifikasi dipicu dari dalam `services/faq.service.js` **hanya setelah** operasi database PostgreSQL (Sequelize) berhasil disimpan, dan dibungkus `try/catch` pada `services/telegram.service.js` agar apabila jaringan atau API Telegram mengalami kegagalan, **proses bisnis web tetap berhasil (`201`/`200`)**.

### Bukti Screenshot Proses Bisnis Web & Notifikasi Telegram

| Proses Bisnis di Web (`/admin` — Tambah FAQ `#12`) | Notifikasi Otomatis Masuk di Telegram Admin |
|---|---|
| ![Proses Bisnis Web](images/week14-02-web-faq-crud.png) | ![Notifikasi Telegram](images/week14-03-telegram-notif.png) |

**Penjelasan:** Ketika admin menambahkan entri FAQ baru melalui halaman **Dasbor Admin** (`ID #12`, Kategori: `Yudisium`, Pertanyaan: `kapan jadwalnya`, Jawaban: `coba`), total FAQ pada dashboard bertambah menjadi `11 entri tersimpan` (`8 bidang akademik`) dan pada detik yang sama (`11:09:39`) backend langsung mengirimkan notifikasi detail perubahan data ke Telegram admin dengan status `Berhasil disimpan ke PostgreSQL`.

---

## 6. Implementasi Bot Command & Otorisasi Admin

| Command | Akses | Sumber Data / Service | Fungsi |
| :--- | :---: | :--- | :--- |
| `/start` / `/help` | Publik (Respon dibedakan Admin vs Non-Admin) | `config/appConfig.js`, `telegramService` | Menampilkan daftar perintah untuk admin, atau pesan pembatasan + Chat ID untuk non-admin. |
| `/faq` | **Admin Only** | `faqService.getAllFaqs()` & `formatFaqListText()` | Mengambil seluruh daftar FAQ akademik dan ringkasan per kategori langsung dari PostgreSQL. |
| `/cari <kata_kunci>` | **Admin Only** | `faqService.getAllFaqs(keyword)` | Mencari FAQ akademik secara aman (*parameterized query* `Op.iLike`) dari PostgreSQL. |
| `/status` | **Admin Only** | `sequelize.authenticate()`, `faqService`, `aimlService`, `geminiConfig` | Mengecek status server, koneksi PostgreSQL, total FAQ aktif, jumlah pola AIML, memori, uptime, dan model Gemini. |
| `/tambah <kategori> \| <pertanyaan> \| <jawaban>` | **Admin Only** | `faqService.validateAndSanitizeFaqPayload()` & `createFaq()` | Memvalidasi, membersihkan input (sanitasi XSS), dan menambahkan FAQ baru langsung dari Telegram ke PostgreSQL. |
| `/hapus <id>` | **Admin Only** | `faqService.deleteFaq()` | Menghapus data FAQ berdasarkan ID dari PostgreSQL langsung melalui Telegram. |

### Bukti Screenshot Bot Command & Otorisasi Admin

| Command `/start` (Mode Admin Terdaftar) | Command `/faq` (Live Data PostgreSQL) |
|---|---|
| ![Command /start Admin](images/week14-04a-cmd-start.png) | ![Command /faq](images/week14-04b-cmd-faq.png) |

| Command `/cari KRS` (Pencarian Parameterized DB) | Command `/status` (Monitoring Sistem & DB) |
|---|---|
| ![Command /cari KRS](images/week14-04c-cmd-cari.png) | ![Command /status](images/week14-04d-cmd-status.png) |

#### Bukti Pembatasan Akses Sebelum Chat ID Terdaftar sebagai Admin
![Pembatasan Akses Non-Admin](images/week14-05-auth-guest.png)

**Penjelasan:** Sebelum Chat ID terdaftar pada `TELEGRAM_CHAT_ID`, bot secara otomatis membatasi akses administratif dan hanya menampilkan pesan informasi umum beserta Chat ID pengguna. Setelah Chat ID didaftarkan pada `.env`, seluruh command administratif (`/start`, `/faq`, `/cari KRS`, `/status`) aktif dan menyajikan data riil langsung dari PostgreSQL (`10 FAQ`, `7 kategori`, `19 aturan AIML`, model `gemini-3-flash-preview`, dan mode `Long Polling`).

---

## 7. Pengujian Integrasi

### A. Ringkasan Pengujian Otomatis (`npm test` — Vitest + Supertest)
Seluruh alur integrasi diuji otomatis melalui 3 suite test baru (`tests/unit/services/telegram.service.test.js`, `tests/unit/services/faq.service.test.js`, dan `tests/integration/telegram.test.js`) bersama seluruh 16 suite test proyek sebelumnya:

- **Total Test Suites:** `19 passed (19)`
- **Total Test Cases:** `133 passed (133)`

### B. Tabel Skenario Pengujian Integrasi (Live & Automated)

| No | Skenario Pengujian | Metode | Hasil Pengujian | Status |
| :---: | :--- | :--- | :--- | :---: |
| 1 | Jalankan web Express + Telegram Bot (Long Polling) | Live (`node app.js`) & Vitest | Server Express (`:3000`) dan 1 proses Long Polling bot berjalan bersamaan tanpa konflik; guard singleton mencegah duplikasi polling. | **Lulus** |
| 2 | Tambah FAQ baru (`#12`) lewat halaman Web `/admin` | Live Browser + Telegram | Data tersimpan di PostgreSQL (`201 Created`, 974 ms) dan notifikasi `FAQ AKADEMIK BARU DITAMBAHKAN` langsung masuk ke Telegram admin. | **Lulus** |
| 3 | Input FAQ invalid pada Web (`400 Bad Request`) | Supertest (`telegram.test.js`) | Validasi menolak payload invalid dan **tidak** mengirim notifikasi Telegram palsu. | **Lulus** |
| 4 | Eksekusi command `/start`, `/faq`, `/cari KRS`, `/status` oleh Admin | Live Telegram (`@chatbot_akademika_paw_bot`) | Bot merespons akurat dengan data live PostgreSQL melalui shared `faqService` (DRY). | **Lulus** |
| 5 | Eksekusi command administratif oleh Non-Admin | Live Telegram (`/start` sebelum daftar) & Vitest | Bot menolak akses administratif untuk non-admin dan database tidak termodifikasi. | **Lulus** |
| 6 | Simulasi kegagalan pengiriman notifikasi Telegram (API error / `502 Bad Gateway`) | Vitest (`mockRejectedValue`) | Proses CRUD pada web **tetap berhasil (`201`/`200`)**, data tetap tersimpan di PostgreSQL, dan token tersensor di log (`[REDACTED_TOKEN]`). | **Lulus** |

### C. Analisis Kendala & Solusi
1. **Perubahan Breaking API pada `node-telegram-bot-api` v2.5.0:**
   - *Kendala:* Instalasi terbaru `npm install node-telegram-bot-api` memasang versi `2.5.0` yang mengubah antarmuka dari konstruktor default `new TelegramBot(...)` (v0.66) menjadi named export `{ Bot }` dengan pola `bot.hears(...)`, `bot.api.sendMessage({ chat_id, text })`, dan `bot.stop()`, sehingga sempat memunculkan `TypeError: TelegramBot is not a constructor`.
   - *Solusi:* Menyesuaikan `config/telegram.js`, `services/telegram.service.js`, `bot/bot.js`, seluruh handler di `bot/handlers/`, serta mock test pada `tests/integration/telegram.test.js` ke API v2.5.0 native berbasis `fetch` yang kompatibel penuh dengan Node.js v24 tanpa *deprecation warning*.
2. **Konflik Polling Ganda (`409 Conflict`) & Pengujian Otomatis:**
   - *Kendala:* Menjalankan polling otomatis saat file di-`require` dapat memicu polling ganda saat *automated test* atau restart server.
   - *Solusi:* Polling hanya dimulai secara eksplisit lewat singleton `startBot()` pada `if (require.main === module)` di `app.js`, serta dihentikan bersih lewat `stopBot()` saat sinyal `SIGINT`/`SIGTERM`.
3. **Resiliensi Proses Bisnis Web terhadap Kegagalan API Telegram:**
   - *Kendala:* Kegagalan jaringan ke server Telegram tidak boleh menggagalkan transaksi CRUD FAQ di halaman web.
   - *Solusi:* Seluruh pemanggilan `bot.api.sendMessage()` dibungkus `try/catch` di `services/telegram.service.js` dan dipicu setelah operasi database berhasil, sehingga sifat notifikasi sepenuhnya *fault-tolerant*.

---

## 8. Kesimpulan

Integrasi Telegram Bot (`@chatbot_akademika_paw_bot`) pada aplikasi **Chatbot Akademika** telah berhasil dibangun dan diuji secara *end-to-end* (live & otomatis). Aplikasi kini mampu mengirimkan notifikasi otomatis ke admin setiap kali terjadi perubahan data FAQ di halaman web, melayani perintah interaktif admin berbasis data live PostgreSQL melalui *shared service layer* (prinsip **DRY**), menjaga keamanan token dan otorisasi admin, serta lulus seluruh **19 suite / 133 automated tests**.
