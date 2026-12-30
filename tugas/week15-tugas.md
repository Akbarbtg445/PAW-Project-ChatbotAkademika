# Laporan Praktikum Week 15 — Pengujian Menyeluruh, Monitoring Performa, dan Refactoring Aplikasi

## 1. Identitas Project dan Deskripsi Aplikasi

- **Nama Aplikasi:** Chatbot Akademika (`PAW-Project-ChatbotAkademika`)
- **Tautan Repositori:** https://github.com/Akbarbtg445/PAW-Project-ChatbotAkademika
- **Tanggal Pengujian:** 30 Desember 2026
- **Deskripsi Singkat:** Aplikasi web asisten informasi akademik kampus yang membantu mahasiswa mencari prosedur KRS, jadwal kuliah, syarat UTS/UAS, pengajuan skripsi, dan layanan administrasi BAAK melalui arsitektur **Hybrid AI** (*AIML Rule-Based Engine* Layer 1 + *Google Gemini Generative AI* Layer 2 dengan *Context Grounding* PostgreSQL), dilengkapi Portal Admin BAAK, keamanan aplikasi web, integrasi Telegram Bot (*Long Polling* & DRY), serta monitoring performa real-time.
- **Teknologi Utama:** Node.js, Express.js (`^4.19.2`), EJS (`^3.1.10`), PostgreSQL + Sequelize ORM (`^6.37.8`), Google Gemini SDK (`@google/generative-ai ^0.24.1`), AIML XML (`19` kategori), Telegram Bot (`node-telegram-bot-api ^2.5.0`), Vitest + Supertest (`^5.1.2`).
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

### Tampilan Aplikasi Utama (`http://localhost:3000/`)
![Tampilan Beranda Chatbot Akademika](images/week15-01-app-home.png)

---

## 2. Hasil Review Kode Bersama Asisten

Code review dilakukan pada baseline commit `f75dadc` (`19` suite / `133` automated test lulus) dengan meninjau struktur folder, controller, service, middleware, handler bot, dan dokumentasi (`docs/week15-code-review.md`).

| No | Bagian Kode yang Direview | Temuan Masalah | Rekomendasi Perbaikan | Status |
| :---: | :--- | :--- | :--- | :---: |
| 1 | `middlewares/validateFaqInput.js`, `services/faq.service.js`, `bot/handlers/faq.handler.js` | Duplikasi aturan validasi ID (`MAX_PG_INT`, regex angka) dan validasi/sanitasi payload FAQ di 3 file berbeda (melanggar DRY). | Sentralisasi ke `utils/faqValidator.js` dan delegasikan ketiga file ke satu sumber kebenaran. | **Selesai** |
| 2 | `controllers/apiController.js`, `bot/handlers/status.handler.js`, `app.js` | Fungsi format uptime (`Xj Ym Zs`) terduplikasi di 2 file, dan `app.js` belum memiliki Express global error handler untuk JSON rusak (`400`) maupun exception tak terduga (`500`). | Ekstrak `formatUptime()` ke `utils/responseFormatter.js` dan buat `middlewares/errorHandler.js`. | **Selesai** |
| 3 | `middlewares/loggerMiddleware.js`, `app.js` | Belum ada `X-Request-Id`, belum ada metrik `p50/p95/p99`, structured JSON log, dan endpoint `/health`, `/ready`, `/api/metrics`. | Tambahkan `requestIdMiddleware.js`, `services/metrics.service.js`, serta `routes/monitoringRoutes.js`. | **Selesai** |
| 4 | `scripts/`, JSDoc, `README.md` | Belum ada skrip E2E & Load Testing, JSDoc belum merata, dan `README.md` belum mencakup Week 15. | Buat `scripts/e2e-test.js`, `scripts/load-test.js`, lengkapi JSDoc, dan perbarui `README.md`. | **Selesai** |

---

## 3. Minimal Dua Sesi Refactoring

### Sesi Refactoring 1 — Sentralisasi Validasi & Sanitasi FAQ (`utils/faqValidator.js`)
- **Masalah & Alasan:** Sebelum refactoring, logika pemeriksaan tipe string, sanitasi HTML (`sanitizeText`), rentang panjang karakter (`2..100`, `3..500`, `3..2000`), dan rentang integer 32-bit PostgreSQL (`1..2147483647`) ditulis ulang di `middlewares/validateFaqInput.js`, `services/faq.service.js`, dan `bot/handlers/faq.handler.js`. Jika aturan berubah, tiga file harus diubah manual.
- **Hasil Perubahan:** Seluruh logika dipusatkan ke `utils/faqValidator.js` (`validateFaqIdValue` & `validateAndSanitizeFaqPayload`) sehingga mengurangi ~130 baris duplikasi kode sambil mempertahankan pesan error kontrak API yang identik.

**Sebelum (`middlewares/validateFaqInput.js` — duplikat ~75 baris validasi manual):**
```js
const validateFaqBody = (req, res, next) => {
  const { kategori, pertanyaan, jawaban } = req.body || {};
  if (typeof kategori !== 'string' || typeof pertanyaan !== 'string' || typeof jawaban !== 'string') {
    return res.status(400).json({ status: 'fail', message: 'Field kategori, pertanyaan, dan jawaban harus bertipe teks (string).' });
  }
  const cleanKategori = sanitizeText(kategori);
  // ... duplikasi pengecekan panjang & kosong yang sama dengan faq.service.js ...
};
```

**Sesudah (`middlewares/validateFaqInput.js` — delegasi bersih ke `utils/faqValidator.js`):**
```js
const validateFaqBody = (req, res, next) => {
  const result = validateAndSanitizeFaqPayload(req.body);
  if (!result.valid) {
    return res.status(400).json({ status: 'fail', message: result.message });
  }
  req.body.kategori = result.data.kategori;
  req.body.pertanyaan = result.data.pertanyaan;
  req.body.jawaban = result.data.jawaban;
  return next();
};
```

### Sesi Refactoring 2 — Shared `formatUptime()` & Global Express Error Handler
- **Masalah & Alasan:** Konversi detik uptime ke string `Xj Ym Zs` tertulis ulang di `controllers/apiController.js` dan `bot/handlers/status.handler.js`. Selain itu, jika klien mengirim JSON rusak (`{"kategori": "KRS", `) ke endpoint API, Express mengembalikan halaman HTML error bawaan alih-alih JSON `400` yang terstruktur.
- **Hasil Perubahan:**
  1. Mengekstrak `formatUptime(uptimeSeconds)` ke `utils/responseFormatter.js` dan memakainya ulang di `apiController.js`, `status.handler.js`, `monitoringController.js`, dan `metrics.service.js`.
  2. Menambahkan `middlewares/errorHandler.js` di akhir `app.js` yang menangani `SyntaxError` / `entity.parse.failed` dengan `400 Bad Request` JSON serta error tak terduga dengan `500` aman yang menyensor API key & token (`maskSensitiveText()`).

---

## 4. Hasil Pengujian Ulang Setelah Refactoring

Setelah kedua sesi refactoring dan penambahan fitur monitoring selesai, seluruh pengujian otomatis dan pengujian End-to-End (E2E) live terhadap server nyata (`http://localhost:3000` + PostgreSQL) dijalankan ulang:

1. **Automated Unit & Integration Tests (`npm test` — Vitest + Supertest):**
   - **Hasil:** **`24 passed (24)` test files — `155 passed (155)` test cases (`0 failed`)**.
   - Meliputi seluruh 133 test lama (Week 7–14) + 22 test baru (`faqValidator.test.js`, `errorHandler.test.js`, `requestIdMiddleware.test.js`, `metrics.service.test.js`, `monitoring.test.js`, dan ekstensi `loggerMiddleware.test.js` & `responseFormatter.test.js`).
   - **Temuan saat pengujian ulang:** Integration test malformed JSON awalnya mengembalikan `request_id: null` karena `requestIdMiddleware` terpasang setelah `express.json()`. Diperbaiki dengan memindahkan `requestIdMiddleware` dan `loggerMiddleware` sebelum body parser di `app.js`, sehingga seluruh 155/155 test lulus.

2. **Live HTTP End-to-End Testing (`npm run test:e2e` — `scripts/e2e-test.js`):**

| No | Skenario E2E Live (`http://localhost:3000`) | Hasil | Durasi | Status |
| :---: | :--- | :--- | :---: | :---: |
| 1 | `GET /health` mengembalikan `200 OK` & `X-Request-Id` | `X-Request-Id=req-b1afacf9-d27` | 54 ms | **Lulus** |
| 2 | `GET /ready` memverifikasi koneksi PostgreSQL | `200 ready (db=connected)` | 94 ms | **Lulus** |
| 3 | `GET /` merender halaman Beranda HTML | `200 OK (43.741 bytes)` | 28 ms | **Lulus** |
| 4 | `GET /login` dan `GET /admin` | `login=200, admin=200` | 7 ms | **Lulus** |
| 5 | `GET /api/status` | `200 online` | 2 ms | **Lulus** |
| 6 | **Berhasil:** Full CRUD FAQ (`POST` → `GET` → `PUT` → `DELETE` → `404`) | Lifecycle ID `#21` bersih & sanitasi `<b>` berhasil | 34 ms | **Lulus** |
| 7 | **Gagal/Validasi:** `POST /api/faq` tipe data salah, ID overflow, & JSON rusak | `wrongType=400, overflowId=400, badJson=400` | 3 ms | **Lulus** |
| 8 | **Berhasil:** `POST /api/chat` sapaan `"Halo"` (AIML Layer 1) | `200 OK (source=aiml)` | 2 ms | **Lulus** |
| 9 | **Gagal/Guardrail:** `POST /api/chat` upaya prompt injection | `400 Bad Request (blocked)` | 1 ms | **Lulus** |
| 10 | `GET /api/metrics` memverifikasi agregasi metrik & structured logs | `totalRequests=16, p50=2ms` | 1 ms | **Lulus** |

**Status Pengujian Ulang:** Seluruh **10/10 skenario E2E** dan **155/155 automated tests** berjalan lancar tanpa error.

---

## 5. Dokumentasi Pengujian End-to-End (Screenshot Terpisah)

Sesuai arahan dosen, bukti pengujian End-to-End (E2E) aplikasi didokumentasikan dalam bentuk rangkaian screenshot terstruktur pada file terpisah:

- **File Dokumentasi E2E:** [tugas/week15-e2e-testing.md](week15-e2e-testing.md)
- **Ringkasan 4 Skenario Live E2E yang Didokumentasikan:**
  1. **Skenario Berhasil — Chatbot AI (`POST /api/chat`):** Pengiriman sapaan `"Halo"` pada antarmuka chat mengembalikan `200 OK` dengan balasan AIML (`images/week15-e2e-01-chat-success.png`).
  2. **Skenario Gagal / Validasi Ditolak — Prompt Injection Guardrail (`POST /api/chat`):** Pengiriman pola *prompt injection* ditolak oleh guardrail dengan `400 Bad Request` dan alert merah di antarmuka (`images/week15-e2e-02-guardrail-fail.png`).
  3. **Skenario Berhasil — Login & CRUD FAQ Admin (`/login` → `/admin` → PostgreSQL):** Login Admin BAAK, penyimpanan data FAQ baru `#22` (`E2E Test`) ke PostgreSQL, verifikasi tampilan pada tabel, lalu penghapusan kembali agar database tetap bersih (`images/week15-e2e-03-admin-crud-success.png`).
  4. **Monitoring & Health Check:** Verifikasi live `GET /health` (`images/week15-e2e-04-health-check.png`), `GET /ready` (`images/week15-02-health-ready.png`), dan `GET /api/metrics` (`images/week15-03-api-metrics.png`), dilengkapi rekapitulasi `npm run test:e2e` (`10/10 LULUS`).

---

## 6. Konfigurasi dan Hasil Load Testing

Pengujian beban dilakukan terhadap server aplikasi nyata (`node app.js` + PostgreSQL lokal) menggunakan script `scripts/load-test.js` (`npm run test:load`):

- **Target URL:** `http://localhost:3000`
- **Jumlah Request:** `200` request per endpoint (total `600` request beban)
- **Concurrency:** `20` worker paralel
- **Endpoint Diuji:** `GET /health`, `GET /`, dan `GET /api/status`

### Tabel Hasil Load Testing Sebenarnya

| Endpoint | p50 | p95 | p99 | RPS | HTTP Status |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `/health` | `4.96 ms` | `15.53 ms` | `15.98 ms` | `2715.22` | `200: 200` |
| `/` | `29.42 ms` | `43.34 ms` | `45.73 ms` | `612.10` | `200: 200` |
| `/api/status` | `3.62 ms` | `4.52 ms` | `4.58 ms` | `5222.16` | `200: 200` |

### Bukti Endpoint Monitoring (`/ready` & `/api/metrics`)

| Readiness Check (`GET /ready`) | Performance Metrics & Structured Logs (`GET /api/metrics`) |
|---|---|
| ![Endpoint /ready](images/week15-02-health-ready.png) | ![Endpoint /api/metrics](images/week15-03-api-metrics.png) |

**Analisis Performa:** Endpoint ringan (`/health` dan `/api/status`) mencapai throughput sangat tinggi (`2.715 – 5.222 RPS`) dengan `p99` di bawah `16 ms`. Halaman utama (`GET /`) yang melakukan query PostgreSQL + rendering template EJS mampu menangani `612.10 RPS` dengan `p50 = 29.42 ms` dan `p99 = 45.73 ms` tanpa satu pun kegagalan (`200: 200` pada ketiga endpoint).

---

## 7. Analisis Log, Error, dan Kendala

### Contoh Structured JSON Request Log (`GET /api/metrics` → `recentLogs`)
```json
{
  "timestamp": "2026-12-30T10:27:24.180Z",
  "request_id": "req-753e023f-6f4",
  "method": "GET",
  "path": "/api/status",
  "status": 200,
  "response_time_ms": 1
}
```
Seluruh request log menyertakan `request_id` (`X-Request-Id`), `method`, `path` (dengan parameter query sensitif seperti `token`, `key`, `password`, `secret` disensor menjadi `[REDACTED]`), `status`, dan `response_time_ms`.

### Rekapitulasi Status Request & Error (Gabungan E2E + Load Testing = 617 Request)

| Status | Jumlah | Keterangan |
| :--- | :---: | :--- |
| `200 OK` | `611` | Seluruh 600 request load testing + 11 request E2E berhasil tanpa kegagalan. |
| `201 Created` | `1` | Pembuatan data FAQ sementara pada skenario E2E CRUD (`POST /api/faq`). |
| `4xx` (`400`: 4, `404`: 1) | `5` | Seluruhnya berasal dari skenario negatif E2E yang memang diharapkan ditolak (`wrongType`, `overflowId`, `badJson`, `promptInjection`, dan verifikasi `404` pasca-DELETE). *(Pada akses browser berikutnya juga tercatat `404` wajar untuk `/favicon.ico`.)* |
| `5xx` (Server Error) | `0` | Tidak ditemukan server error selama seluruh pengujian E2E maupun beban 600 request. |
| `Timeout` / Gagal Koneksi | `0` | Seluruh request selesai jauh di bawah batas timeout (`5000 ms`). |

### Metrik Memori & Kendala Selama Pengujian
- **Penggunaan Memori Proses (`GET /api/metrics` pasca load test):** `heapUsedMB = 28.27 MB`, `heapTotalMB = 39.64 MB`, `rssMB = 96.23 MB` (stabil, tidak ada indikasi *memory leak*).
- **Kendala yang Ditemukan & Solusi:**
  1. Pada pengujian awal global `errorHandler`, body JSON rusak menghasilkan `request_id: null` karena `express.json()` terpasang lebih awal dari `requestIdMiddleware`. Solusi: memindahkan `requestIdMiddleware` dan `loggerMiddleware` ke atas `express.json()` di `app.js` agar setiap request (termasuk JSON rusak `400`) tetap terlacak dengan `X-Request-Id`.
  2. Pada pengujian beban 600 request (`concurrency: 20`), seluruh pengujian berjalan **tanpa error (`0` error `5xx`, `0` timeout)**.

---

## 8. Implementasi JSDoc

Dokumentasi **JSDoc** (`@module`, `@typedef`, `@param`, `@returns`, `@async`) telah diterapkan pada modul-modul inti aplikasi, meliputi:
- **Utilities:** `utils/faqValidator.js`, `utils/sanitizer.js`, `utils/responseFormatter.js`
- **Services:** `services/faq.service.js`, `services/metrics.service.js`, `services/aiml.service.js`, `services/gemini.service.js`, `services/telegram.service.js`
- **Controllers:** `controllers/monitoringController.js`, `controllers/apiController.js`, `controllers/chat.controller.js`, `controllers/viewController.js`
- **Middlewares & Config:** `middlewares/errorHandler.js`, `middlewares/requestIdMiddleware.js`, `middlewares/loggerMiddleware.js`, `middlewares/validateFaqInput.js`, `config/appConfig.js`

### Contoh Implementasi JSDoc pada Aplikasi

**1. `utils/faqValidator.js`:**
```js
/**
 * Memvalidasi parameter ID FAQ agar berupa bilangan bulat positif dalam rentang PostgreSQL INT.
 * @param {string|number|null|undefined} rawId - Nilai ID mentah dari parameter URL atau command.
 * @returns {FaqIdValidationResult} Hasil validasi ID FAQ.
 */
function validateFaqIdValue(rawId) {
  // Implementasi validasi digit positif & batas MAX_PG_INT (2147483647)
}
```

**2. `services/metrics.service.js`:**
```js
/**
 * Menghitung nilai persentil ke-p dari array durasi dalam milidetik.
 * @param {number[]} values - Array angka durasi request (ms).
 * @param {number} percentile - Persentil target (mis. 50, 95, 99).
 * @returns {number} Nilai persentil yang dibulatkan 2 angka desimal.
 */
function calculatePercentile(values, percentile) {
  // Implementasi sorting & perhitungan persentil p50/p95/p99
}
```

---

## 9. Ringkasan Perubahan `README.md` dan Dokumentasi Aplikasi

File `README.md` telah diperbarui agar 100% mencerminkan kondisi aktual aplikasi dari Week 7 hingga Week 15:
1. **Header, Deskripsi Proyek & Tech Stack:** Diperbarui menjadi `Week 7 – Week 15` beserta daftar dependency aktual dari `package.json` (`express`, `ejs`, `sequelize`, `pg`, `@google/generative-ai`, `node-telegram-bot-api`, `vitest`, `supertest`).
2. **Struktur Folder Proyek:** Diperbarui agar mencakup folder dan file terbaru (`bot/`, `docs/`, `migrations/`, `seeders/`, `tests/`, `tugas/`, `uml/`, `utils/faqValidator.js`, `services/metrics.service.js`, `middlewares/errorHandler.js`, `middlewares/requestIdMiddleware.js`, `controllers/monitoringController.js`, `routes/monitoringRoutes.js`, `scripts/e2e-test.js`, `scripts/load-test.js`).
3. **Dokumentasi Endpoint Monitoring & Testing:** Menambahkan tabel endpoint `/health`, `/ready`, `/api/metrics`, panduan perintah `npm test`, `npm run test:e2e`, `npm run test:load`, serta checklist pemenuhan **Tahap Week 15**.
