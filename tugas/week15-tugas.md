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
