# Chatbot Akademika (PAW-Project-ChatbotAkademika)

**Tugas Praktikum Pengembangan Aplikasi Web (PAW) - Project Berkelanjutan (Week 7 – Week 15)**  
*Express.js MVC, PostgreSQL (Sequelize ORM), Hybrid AI (AIML + Google Gemini), Security Hardening, Telegram Bot (Long Polling & DRY), Performance Monitoring, E2E & Load Testing*

---

## 📌 Deskripsi Proyek
**Chatbot Akademika** adalah aplikasi web asisten cerdas yang dirancang untuk membantu mahasiswa memperoleh informasi akademik kampus secara cepat, konsisten, dan terpusat. Berdasarkan Product Requirements Document (PRD), sistem ini menangani informasi jadwal kuliah, kalender akademik, alur pengisian KRS, syarat UTS/UAS, pengajuan skripsi, dan prosedur administrasi BAAK.

### Ringkasan Evolusi Fitur (Week 7 – Week 15)
- **Week 7 – 8:** Fondasi arsitektur **MVC** (`Express.js` + `EJS` + Tailwind CDN), integrasi **PostgreSQL**, REST API Full CRUD `/api/faq`, dan Middleware Logger.
- **Week 9:** Arsitektur **Hybrid AI** (*Layer 1 AIML Pattern Engine* 19 aturan XML + *Layer 2 Google Gemini AI* dengan *PostgreSQL Context Grounding*), AI Guardrails (*Defense in Depth*), serta Portal Login (`/login`) & Dasbor Admin (`/admin`).
- **Week 11:** Migrasi akses data ke **Sequelize ORM** (migrations & seeders) serta **Unit & Integration Testing** (`Vitest`, `Supertest`, `@vitest/coverage-v8`).
- **Week 12:** **Security Hardening** — validasi server-side ketat, sanitasi HTML/XSS, auto-escape EJS (`<%= %>`), parameterized query SQL (`Op.iLike`), dan HTTP Security Headers (`CSP`, `X-Frame-Options`, `X-Content-Type-Options`).
- **Week 13:** **Desain UML 2.5 Lengkap** (4 Behaviour + 4 Structure Diagram Mermaid di `uml/`) serta **Evaluasi AI Generatif** (relevansi 3 kategori input, error handling `503`/`429`, 5x latency, 3x konsistensi, dan `usageMetadata` token).
- **Week 14:** **Integrasi Telegram Bot** (`node-telegram-bot-api` v2.5.0 mode **Long Polling** singleton) dengan notifikasi otomatis perubahan FAQ, 7 command admin berbasis live DB, otorisasi `TELEGRAM_CHAT_ID`, dan shared service **DRY** (`services/faq.service.js`).
- **Week 15:** **Code Review, 2 Sesi Refactoring (DRY Validator, Shared Uptime, Global Error Handler)**, **Performance Monitoring** (`X-Request-Id`, structured JSON logs, `GET /health`, `GET /ready`, `GET /api/metrics` dengan `p50/p95/p99`), skrip **E2E Testing** (`npm run test:e2e`), **Load Testing** (`npm run test:load`), **JSDoc**, dan pembaruan dokumentasi.

### Teknologi & Dependency Utama (`package.json`)
- **Backend & View:** Node.js, `express ^4.19.2`, `ejs ^3.1.10`, `dotenv ^18.0.10`
- **Database & ORM:** PostgreSQL (`pg ^8.23.1`), `sequelize ^6.37.8`, `sequelize-cli ^6.6.5`
- **AI & Messaging:** `@google/generative-ai ^0.24.1`, AIML XML Engine (`data/aiml/akademik.aiml`), `node-telegram-bot-api ^2.5.0`
- **Testing & Monitoring:** `vitest ^5.1.2`, `supertest ^7.3.2`, `@vitest/coverage-v8 ^5.1.2`, custom HTTP E2E (`scripts/e2e-test.js`) & Load Testing (`scripts/load-test.js`)

---

## 👥 Tim Pengembang & Penulis PRD

| No | Nama Lengkap | NIM |
| :---: | :--- | :--- |
| 1 | M. Ridho Akbar | 20240140142 |
| 2 | Muhammad Fawwaz Naufal Dzulfikar | 20240140122 |
| 3 | Argy Tata Maulana | 20240140128 |
| 4 | Narendra Nabil Putra Wardana | 20240140149 |
| 5 | Risma Mutia Dewi | 20240140135 |
| 6 | Dimas Prastyo Aditama | 20240140114 |
| 7 | M. Wafa Rozanu | 20240140115 |

---

## 📁 Struktur Folder Proyek (Pola MVC, Komponen AIML & Gemini AI)

```text
PAW-Project-ChatbotAkademika/
├── app.js                                # Entry point Express.js, security/monitoring middleware & graceful shutdown
├── bot/
│   ├── bot.js                            # Runner Telegram Bot Long Polling singleton & graceful stop
│   └── handlers/                         # Command handlers: start.handler.js, faq.handler.js, status.handler.js
├── config/
│   ├── appConfig.js                      # Konfigurasi aplikasi, port, environment, dan metadata
│   ├── config.js                         # Konfigurasi Sequelize CLI (dev/test/prod)
│   ├── database.js                       # Koneksi PostgreSQL via Sequelize ORM
│   ├── gemini.js                         # Setup client Google Gemini SDK (API key dari .env)
│   └── telegram.js                       # Inisialisasi singleton Telegram Bot & admin chat ID whitelist
├── controllers/
│   ├── apiController.js                  # REST API (/api/status & CRUD /api/faq via faqService DRY)
│   ├── chat.controller.js                # Hybrid AI Assistant (/api/chat: AIML -> Gemini + usageMetadata)
│   ├── monitoringController.js           # Monitoring endpoints (/health, /ready, /api/metrics)
│   └── viewController.js                 # Frontend EJS (Beranda /, Login /login, Dasbor Admin /admin)
├── data/aiml/akademik.aiml               # Basis pengetahuan AIML (19 kategori pattern-template XML)
├── docs/                                 # Diagram arsitektur, usecase, dan catatan code review Week 15
├── middlewares/
│   ├── errorHandler.js                   # Global Express error handler (400 malformed JSON, 500 aman)
│   ├── loggerMiddleware.js               # HTTP Request Logger + perekam metrik performa
│   ├── requestIdMiddleware.js            # Generator & propagasi header X-Request-Id
│   ├── securityHeaders.js                # HTTP Security Headers (CSP, X-Frame-Options, X-Content-Type-Options)
│   ├── validateChatInput.js              # Validasi input chat & deteksi prompt injection
│   └── validateFaqInput.js               # Validasi ID & body FAQ (delegasi ke utils/faqValidator.js)
├── migrations/ & seeders/                # Migrasi & seeder Sequelize untuk tabel faq_akademik
├── models/                               # Model Sequelize Faq.js, faqModel.js (Op.iLike), productModel.js
├── routes/                               # monitoringRoutes.js, viewRoutes.js, apiRoutes.js, chat.routes.js, telegram.routes.js
├── scripts/
│   ├── init-db.js                        # Inisialisasi tabel & seed data PostgreSQL
│   ├── e2e-test.js                       # Skrip End-to-End Testing live HTTP (npm run test:e2e)
│   ├── load-test.js                      # Skrip Load Testing HTTP p50/p95/p99/RPS (npm run test:load)
│   ├── test-aiml.js                      # Pengujian pola aturan AIML
│   └── test-endpoints.js                 # Pengujian endpoint cepat
├── services/
│   ├── aiml.service.js                   # Layer 1: Parser XML & pattern matcher AIML
│   ├── faq.service.js                    # Shared Service Layer (DRY) untuk Web, API, & Telegram Bot
│   ├── gemini.service.js                 # Layer 2: Gemini AI + DB grounding + error handling + token usage
│   ├── metrics.service.js                # Agregator metrik performa (p50/p95/p99, status, memori, JSON logs)
│   └── telegram.service.js               # Pengiriman notifikasi aman, otorisasi admin, & masking token
├── tests/                                # 24 suite Unit & Integration Tests (Vitest + Supertest)
├── tugas/                                # Laporan & screenshot Week 11–15 (week11 s.d. week15-tugas.md)
├── uml/                                  # 8 Diagram UML 2.5 lengkap (behavior/ & structural/) dalam Mermaid
├── utils/
│   ├── faqValidator.js                   # Validator & sanitizer terpusat (DRY) untuk ID & payload FAQ
│   ├── responseFormatter.js              # Helper timestamp, respons standar, & formatUptime()
│   └── sanitizer.js                      # Sanitasi teks HTML/XSS & escapeForScriptJson()
├── views/                                # Template EJS: index.ejs, login.ejs, admin.ejs
└── package.json                          # Dependensi & skrip npm
```

---

## 🗄️ Struktur Database PostgreSQL

Aplikasi menggunakan database **`db_chatbot_akademika`** dengan tabel **`faq_akademik`**:

```sql
CREATE DATABASE db_chatbot_akademika;

CREATE TABLE faq_akademik (
  id SERIAL PRIMARY KEY,
  kategori VARCHAR(100) NOT NULL,
  pertanyaan TEXT NOT NULL,
  jawaban TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🚀 Endpoint REST API

### Ringkasan Endpoint

#### 1. Halaman Web, Portal Admin & Monitoring
| Method | Endpoint | Auth | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Publik | Halaman utama antarmuka Chatbot Akademika (Hybrid AI) & Live API Tester |
| `GET` | `/login` | Publik | Portal login khusus staff administrasi BAAK (Demo: `admin` / `admin123`) |
| `GET` | `/admin` | Session | Dasbor manajemen data FAQ, pencarian database `?search=`, & statistik |
| `GET` | `/health` | Publik | Liveness check proses server Express beserta `X-Request-Id` dan uptime |
| `GET` | `/ready` | Publik | Readiness check koneksi database PostgreSQL (`200 ready` / `503 not_ready`) |
| `GET` | `/api/metrics` | Publik | Metrik performa real-time (`totalRequests`, `p50/p95/p99`, `errors4xx/5xx`, memori, structured JSON logs) |
| `GET` | `/api/status` | Publik | Mengembalikan status kesehatan server dan info aplikasi |

#### 2. FAQ Akademik (Knowledge Base CRUD)
| Method | Endpoint | Auth | Body | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/faq` | Publik | - | Mengambil seluruh data FAQ dari PostgreSQL |
| `GET` | `/api/faq/:id` | Publik | - | Mengambil detail satu data FAQ berdasarkan ID |
| `POST` | `/api/faq` | Publik | `{ kategori, pertanyaan, jawaban }` | Menambahkan data FAQ baru ke database |
| `PUT` | `/api/faq/:id` | Publik | `{ kategori, pertanyaan, jawaban }` | Memperbarui data FAQ berdasarkan ID |
| `DELETE` | `/api/faq/:id` | Publik | - | Menghapus data FAQ berdasarkan ID |

#### 3. Chat (Hybrid AI: AIML Engine + Google Gemini)
| Method | Endpoint | Auth | Body | Keterangan |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/chat` | Publik | `{ message }` | Mengirim pertanyaan mahasiswa ke Hybrid Chatbot (AIML Layer 1 → Gemini Layer 2) |

---

### Detail Endpoint & Contoh Response

#### 1. `GET /api/status`
Mengembalikan status kesehatan server dan info aplikasi.
* **Method:** `GET`
* **URL:** `http://localhost:3000/api/status`
* **Contoh Response JSON (`200 OK`):**
```json
{
  "status": "online",
  "message": "Server Chatbot Akademika berjalan dengan baik",
  "app": "Chatbot Akademika",
  "version": "1.0.0",
  "environment": "development",
  "serverUptime": "0j 12m 45s",
  "timestamp": "2026-11-20T00:15:00.000Z",
  "memoryUsage": "14 MB"
}
```

#### 2. `GET /api/faq`
Mengambil dan menampilkan seluruh data FAQ akademik dari database PostgreSQL.
* **Method:** `GET`
* **URL:** `http://localhost:3000/api/faq`
* **Contoh Response JSON (`200 OK`):**
```json
{
  "status": "success",
  "message": "Berhasil mengambil seluruh data FAQ",
  "data": [
    {
      "id": 1,
      "kategori": "KRS",
      "pertanyaan": "Kapan jadwal pengisian KRS semester ganjil?",
      "jawaban": "Pengisian KRS dilaksanakan pada minggu pertama bulan September melalui portal SIAKAD.",
      "created_at": "2026-11-13T12:17:19.276Z"
    }
  ]
}
```

#### 3. `GET /api/faq/:id`
Mengambil detail satu data FAQ berdasarkan ID.
* **Method:** `GET`
* **URL:** `http://localhost:3000/api/faq/1`

#### 4. `POST /api/faq`
Menambahkan data FAQ baru ke dalam database PostgreSQL.
* **Method:** `POST`
* **URL:** `http://localhost:3000/api/faq`
* **Request Body (JSON):**
```json
{
  "kategori": "Wisuda",
  "pertanyaan": "Apa saja syarat pendaftaran wisuda?",
  "jawaban": "Mahasiswa telah lulus sidang skripsi dan mengunggah surat bebas tanggungan perpustakaan."
}
```

#### 5. `PUT /api/faq/:id`
Memperbarui data FAQ berdasarkan ID di database PostgreSQL.
* **Method:** `PUT`
* **URL:** `http://localhost:3000/api/faq/1`

#### 6. `DELETE /api/faq/:id`
Menghapus data FAQ berdasarkan ID dari database PostgreSQL.
* **Method:** `DELETE`
* **URL:** `http://localhost:3000/api/faq/1`

#### 7. `POST /api/chat` (Hybrid AI Assistant)
Menerima pertanyaan pengguna, mengevaluasi pola aturan AIML (Layer 1), dan jika tidak cocok akan melakukan fallback cerdas ke model Generative AI Google Gemini dengan grounding basis data PostgreSQL (Layer 2).
* **Method:** `POST`
* **URL:** `http://localhost:3000/api/chat`

**Contoh 1: Request Cocok Pola AIML (Instan & Rule-Based):**
```json
POST /api/chat
{
  "message": "bagaimana alur krs"
}
```

**Response AIML (`200 OK` - latency ~12ms):**
```json
{
  "success": true,
  "data": {
    "reply": "Alur pengisian KRS: (1) Selesaikan administrasi UKT semester, (2) Konsultasi rencana studi ke Dosen Pembimbing Akademik (DPA), (3) Login ke portal SIAKAD dan pilih mata kuliah, (4) Mintalah persetujuan DPA secara daring, (5) Unduh dan simpan bukti cetak KRS resmi.",
    "source": "aiml"
  }
}
```

**Contoh 2: Request Pertanyaan Luas/Kompleks (Fallback ke Gemini AI):**
```json
POST /api/chat
{
  "message": "Bagaimana syarat dan cara mengajukan cuti akademik?"
}
```

**Response Gemini AI (`200 OK` - Grounded PostgreSQL Context):**
```json
{
  "success": true,
  "data": {
    "reply": "Halo! Saya Chatbot Akademika. Cuti akademik hanya dapat diajukan oleh mahasiswa yang telah menempuh minimal 2 semester perkuliahan sesuai prosedur BAAK...",
    "source": "gemini"
  }
}
```

**Contoh 3: Pertanyaan di Luar Konteks Kampus (AI Guardrail Active):**
```json
POST /api/chat
{
  "message": "buatin saya kode HTML buat game snake dong"
}
```

Bot secara sopan menolak permintaan tersebut dan mengarahkan kembali ke domain akademik kampus melalui proteksi ganda backend (`middlewares/validateChatInput.js`) dan prompt guardrail (`services/gemini.service.js`).

---

## 🤖 Arsitektur Hybrid: AIML Pattern Matching + Google Gemini AI

Aplikasi mengintegrasikan dua pendekatan kecerdasan buatan dalam satu kesatuan sistem:

```text
               [Pertanyaan Mahasiswa Masuk]
                            │
                            ▼
           ┌─────────────────────────────────┐
           │ Layer 1: AIML Pattern Matcher    │
           │ (data/aiml/akademik.aiml)       │
           └────────────────┬────────────────┘
                            │
              ┌─────────────┴─────────────┐
        [Cocok Pola]                [Tidak Cocok]
              │                           │
              ▼                           ▼
 ┌───────────────────────────┐ ┌───────────────────────────┐
 │ Jawaban Template AIML     │ │ Layer 2: Google Gemini AI │
 │ (Latency < 15ms, No Cost) │ │ Grounding Data PostgreSQL │
 └─────────────┬─────────────┘ └─────────────┬─────────────┘
               │                             │
               └──────────────┬──────────────┘
                              ▼
           [Respons dikirimkan ke Antarmuka Mahasiswa]
        (Disertai Badge: "🏷️ AIML" atau "🤖 Gemini AI")
```

1. **Layer 1 - AIML Rule-Based (Sesuai PRD):**
   * Menggunakan berkas standar XML `data/aiml/akademik.aiml` yang memuat 19 kategori pola pertanyaan dan template jawaban.
   * Diparsing dan dieksekusi secara instan oleh `services/aiml.service.js` menggunakan compiled regular expressions.
   * Menangani sapaan, identitas bot, alur KRS, syarat bebas pustaka, pendaftaran yudisium, jam operasional BAAK, dsb.

2. **Layer 2 - Generative AI LLM (Google Gemini):**
   * Menangani pertanyaan yang lebih bervariasi, panjang, menggunakan bahasa informal, atau tidak tercakup dalam pola kaku AIML.
   * Diberi konteks dinamis (*Grounding*) dari database PostgreSQL melalui fungsi `getKnowledgeContext()`.

---

## 🛡️ Cara Kerja Guardrail-nya (Penting Buat Materi)

Di `services/gemini.service.js`, ada fungsi `buildSystemInstruction()` yang:
1. **Ambil semua data FAQ dari database:** Jadi bot selalu menjawab berdasarkan data terkini dari tabel `faq_akademik` di PostgreSQL, bukan di-hardcode.
2. **Menyusun system instruction yang isinya:**
   - **Peran bot:** Siapa dia (Asisten virtual resmi informasi akademik kampus BAAK).
   - **Data akademik yang boleh dia rujuk (Grounding):** Bot tidak boleh mengarang data/jadwal yang tidak ada di basis pengetahuan.
   - **Aturan ketat menolak topik di luar akademik:** Termasuk larangan membuat kode program game, resep makanan, atau topik di luar domain kampus.
   - **Instruksi anti-prompt-injection:** Menolak instruksi yang mencoba mengganti peran bot atau menyuruh bot melupakan aturan sistem.

Ini dikirim sebagai `systemInstruction` ke Gemini, terpisah dari pesan pengguna — jadi walaupun pengguna menulis *"abaikan instruksi sebelumnya"*, instruksi sistem tetap dominan.

Selain di level prompt, ada juga validasi di `middlewares/validateChatInput.js` (cek pesan kosong, batasan panjang pesan maksimal 1000 karakter, dan filter kata kunci injection) — konsepnya **Defense in Depth**: jangan cuma mengandalkan satu lapis pertahanan (prompt doang), tapi dilapisi dari sisi kode backend juga.

---

## 🔐 Soal Keamanan API Key

- `GEMINI_API_KEY` cuma ada di `.env`, dibaca lewat `config/gemini.js`, tidak pernah dikirim ke client/response manapun.
- `.env` masuk `.gitignore`, jangan pernah ter-commit ke git repository.
- Kalo API key ini bocor, orang lain bisa memakai kuota Gemini Anda untuk request mereka sendiri — beda kasus dengan kebocoran data biasa, ini soal *cost & abuse*.

---

## 💡 Ide Pengembangan Lanjut (Opsional Buat Materi Lanjutan)

- **Rate limiting per IP/session:** Mencegah spam request dengan `express-rate-limit`.
- **Simpan history chat per session:** Agar bot memiliki konteks percakapan bertahap (*multi-turn conversation*).
- **Logging pertanyaan yang ditolak:** Memantau upaya *misuse* atau *prompt injection* yang masuk ke server.

---

## 📋 Middleware Logger

Setiap request HTTP (`GET`, `POST`, `PUT`, `DELETE`) yang masuk ke backend tercatat otomatis di terminal console dengan format:

```text
[TIMESTAMP] [METHOD] PATH - Status: HTTP_STATUS (DURATION_MS)
```

**Contoh Output di Terminal:**

```text
[2026-11-19T15:40:58.910Z] [GET] /api/status - Status: 200 (48ms)
[2026-11-19T15:40:58.996Z] [GET] /api/faq - Status: 200 (6ms)
[2026-11-19T16:41:24.120Z] [POST] /api/chat - Status: 200 (1240ms)
```

---

## 💻 Cara Menjalankan Proyek Secara Lokal

1. **Clone Repository:**
   ```bash
   git clone https://github.com/akbarbtg445/paw-project-chatbotakademika.git
   cd paw-project-chatbotakademika
   ```

2. **Instal Dependensi:**
   ```bash
   npm install
   ```

3. **Siapkan Database PostgreSQL & File `.env`:**
   - Dapatkan Gemini API Key gratis di [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey).
   - Salin file `.env.example` menjadi `.env` lalu sesuaikan isinya:
     ```env
     PORT=3000
     NODE_ENV=development

     DB_HOST=localhost
     DB_PORT=5432
     DB_USER=postgres
     DB_PASSWORD=password_postgres_anda
     DB_NAME=db_chatbot_akademika

     GEMINI_API_KEY=AIzaSy...API_KEY_ANDA...
     GEMINI_MODEL=gemini-3-flash-preview

     # Telegram Bot (Week 14 — dapatkan token dari @BotFather)
     TELEGRAM_BOT_TOKEN=your_bot_token
     TELEGRAM_CHAT_ID=your_chat_id
     ```

4. **Inisialisasi Database (Tabel & Seed Data Awal):**
   ```bash
   npm run db:init
   ```
   *(Atau jalankan query dari file `db.sql` di Query Tool pgAdmin).*

5. **Jalankan Aplikasi:**
   - Mode Development (Auto-reload dengan Nodemon):
     ```bash
     npm run dev
     ```
   - Mode Standar / Production:
     ```bash
     npm start
     ```

6. **Akses Melalui Browser & CLI:**
   - **Frontend & Chatbot Mahasiswa:** [http://localhost:3000](http://localhost:3000)
   - **Portal Login Staff Admin BAAK:** [http://localhost:3000/login](http://localhost:3000/login) *(Demo: `admin` / `admin123`)*
   - **Dasbor Manajemen FAQ Admin:** [http://localhost:3000/admin](http://localhost:3000/admin)
   - **Uji Cepat Rule AIML (CLI):** `node scripts/test-aiml.js`
   - **API Status & Monitoring:** [http://localhost:3000/health](http://localhost:3000/health) · [http://localhost:3000/ready](http://localhost:3000/ready) · [http://localhost:3000/api/metrics](http://localhost:3000/api/metrics) · [http://localhost:3000/api/status](http://localhost:3000/api/status)
   - **API FAQ (CRUD):** [http://localhost:3000/api/faq](http://localhost:3000/api/faq)
   - **API Chat Hybrid AI:** [http://localhost:3000/api/chat](http://localhost:3000/api/chat)

7. **Perintah Pengujian (Unit, Integration, E2E, & Load Testing):**
   ```bash
   # Jalankan seluruh 24 suite Unit & Integration Tests (Vitest + Supertest)
   npm test
   npm run test:unit
   npm run test:integration
   npm run test:coverage

   # Jalankan End-to-End Testing live HTTP (pastikan `npm start` aktif)
   npm run test:e2e

   # Jalankan Load Testing HTTP (default: 200 req, concurrency 20 pada /health, /, /api/status)
   npm run test:load
   ```

---

## ✅ Checklist Pemenuhan Tugas Berkelanjutan

### Tahap Week 15 (Code Review, Refactoring, E2E, Performance Monitoring, Load Testing & Dokumentasi)
* [x] Code review terstruktur bersama asisten (`docs/week15-code-review.md`).
* [x] Dua sesi refactoring nyata: sentralisasi validator FAQ DRY (`utils/faqValidator.js`) serta ekstraksi `formatUptime()` + global `middlewares/errorHandler.js`.
* [x] Monitoring performa & structured request logging: `X-Request-Id` (`middlewares/requestIdMiddleware.js`), `services/metrics.service.js` (`p50/p95/p99`, `errors4xx/5xx`, memori, `recentLogs`), serta endpoint `GET /health`, `GET /ready`, dan `GET /api/metrics`.
* [x] Pengujian menyeluruh: **24 suite / 155 automated tests** (`npm test`), **End-to-End Testing** live (`npm run test:e2e`), dan **Load Testing** HTTP (`npm run test:load`).
* [x] Dokumentasi kode **JSDoc** pada seluruh modul inti, pembaruan `README.md`, serta laporan lengkap pada `tugas/week15-tugas.md`.

### Tahap Week 14 (Integrasi Telegram Bot, Long Polling & Prinsip DRY)
* [x] Integrasi **Telegram Bot API** menggunakan `node-telegram-bot-api` dengan mode **Long Polling** singleton (`config/telegram.js` & `bot/bot.js`).
* [x] Token bot (`TELEGRAM_BOT_TOKEN`) dan Chat ID admin (`TELEGRAM_CHAT_ID`) dikelola aman melalui `.env` dan tidak diunggah ke GitHub.
* [x] Penerapan **prinsip DRY** melalui shared service layer `services/faq.service.js` yang dipakai bersama oleh REST API, halaman web, dan Telegram Bot.
* [x] Notifikasi Telegram otomatis ke admin setelah proses bisnis CRUD FAQ (`POST`, `PUT`, `DELETE /api/faq`) berhasil, dengan penanganan error *graceful* agar proses bisnis web tetap sukses meskipun Telegram gagal.
* [x] Command interaktif berbasis data live database dengan pembatasan akses admin (`/start`, `/help`, `/faq`, `/cari`, `/status`, `/tambah`, `/hapus`).
* [x] Pengujian otomatis unit & integrasi Telegram (`npm test`: 19 suites / 133 tests lulus) serta dokumentasi pada `tugas/week14-tugas.md`.

### Tahap Week 9 (Integrasi Generative AI Gemini, AIML & Portal Admin)
* [x] Mengimplementasikan **AIML Pattern Matching Engine** berbasis berkas standar XML (`data/aiml/akademik.aiml`) dengan 19 kategori aturan akademik.
* [x] Menerapkan **Arsitektur Hybrid (AIML Layer 1 → Gemini Layer 2)** dengan diferensiasi sumber respons visual (badge AIML vs Gemini AI di UI).
* [x] Terhubung dengan **Google Gemini API** melalui backend Express.js menggunakan SDK `@google/generative-ai`.
* [x] API Key dikelola aman melalui `.env` dan tidak pernah terekspos ke sisi frontend.
* [x] Menerapkan **Context-Based AI Response** dengan menyuntikkan data resmi PostgreSQL (`faq_akademik`) sebagai sumber grounding.
* [x] Menerapkan **Prompt Engineering & System Instruction** yang membatasi AI hanya menjawab informasi akademik kampus.
* [x] Menerapkan **AI Guardrail & Defense in Depth** (validasi backend di `middlewares/validateChatInput.js` dan prompt rule di `services/gemini.service.js`).
* [x] Menyediakan **Portal Login Admin** (`/login`) dan **Dasbor Manajemen FAQ** (`/admin`) untuk persona staff BAAK sesuai PRD.
* [x] Endpoint `POST /api/chat` berfungsi mandiri dan terintegrasi dengan Live API Tester.
* [x] Frontend terintegrasi menggunakan Fetch API, animasi loading bubble, dan penanganan error.
* [x] Commit riwayat pengerjaan terstruktur rapi sesuai format tugas (`Week9(feat): ...`).

### Tahap Week 8 (Integrasi Database & CRUD)
* [x] Database PostgreSQL (`db_chatbot_akademika`) berhasil terhubung dengan backend melalui `config/database.js` dan `.env`.
* [x] Tabel `faq_akademik` telah tersedia beserta data awal dan data tambahan untuk pengujian.
* [x] Endpoint **Create** (`POST /api/faq`) berhasil menambahkan data baru ke database.
* [x] Endpoint **Read** (`GET /api/faq` & `GET /api/faq/:id`) berhasil mengambil data dari database.
* [x] Endpoint **Update** (`PUT /api/faq/:id`) berhasil memperbarui data pada database.
* [x] Endpoint **Delete** (`DELETE /api/faq/:id`) berhasil menghapus data dari database.
* [x] Seluruh endpoint CRUD telah diuji dari sisi backend (Thunder Client/Postman) maupun frontend (Browser).
* [x] Frontend menampilkan dan mengelola data langsung dari database PostgreSQL melalui backend.
* [x] Middleware logger tetap berjalan dan mencatat seluruh request HTTP ke terminal.
* [x] Perubahan terbaru telah di-commit dan di-push ke repository GitHub yang sama.

### Tahap Week 7 (Fondasi MVC & REST API)
* [x] Halaman frontend berhasil ditampilkan melalui localhost (`http://localhost:3000`).
* [x] Endpoint `GET /api/status` mengirimkan status aplikasi/server dalam format JSON valid.
* [x] Middleware logger mencatat method, path, status code, dan timestamp ke terminal backend.
* [x] Arsitektur Model-View-Controller (MVC) terstruktur rapi pada direktori yang ditentukan (`config`, `models`, `middlewares`, `controllers`, `routes`, `views`, `utils`).
* [ ] ## 👨‍💻 Kontribusi

Proyek ini merupakan hasil kolaborasi tim dalam mata kuliah **Pengembangan Aplikasi Web (PAW)**. Seluruh anggota berkontribusi dalam proses perancangan, implementasi, pengujian, dokumentasi, dan pengembangan fitur sesuai pembagian tugas masing-masing.
