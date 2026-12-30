# Code Review Bersama Asisten — Week 15

**Project:** Chatbot Akademika (`PAW-Project-ChatbotAkademika`)  
**Tanggal Review:** 30 Desember 2026  
**Kondisi Awal:** Branch `main` (commit `f75dadc`), seluruh fitur Week 7–14 aktif (MVC, PostgreSQL/Sequelize, Hybrid AIML + Google Gemini AI, Security Hardening, UML, Telegram Bot Long Polling).

## 1. Area Kode yang Direview

1. **Validasi & Sanitasi Input:** `middlewares/validateFaqInput.js`, `services/faq.service.js`, dan `bot/handlers/faq.handler.js`.
2. **Utilitas & Penanganan Error:** `utils/responseFormatter.js`, `controllers/apiController.js`, `bot/handlers/status.handler.js`, dan `app.js`.
3. **Logging & Monitoring Performa:** `middlewares/loggerMiddleware.js` dan endpoint kesehatan server.
4. **Dokumentasi Kode & Panduan Developer:** JSDoc pada layer controller/service/utility serta kelengkapan `README.md`.

## 2. Temuan Utama & Rekomendasi Asisten

| No | Area | Temuan Masalah | Rekomendasi Perbaikan |
| :---: | :--- | :--- | :--- |
| 1 | **Duplikasi Validasi FAQ (DRY)** | Logika validasi ID (`MAX_PG_INT`, regex digit) dan validasi panjang/tipe body FAQ tertulis ulang di 3 tempat (`validateFaqInput.js`, `faq.service.js`, `faq.handler.js`). | Ekstrak validator tunggal ke `utils/faqValidator.js` dan pakai ulang di middleware, service, dan handler bot. |
| 2 | **Duplikasi Formatter Uptime & Error Handler Global** | Fungsi format uptime (`Xj Ym Zs`) terduplikasi di `apiController.js` dan `status.handler.js`. Selain itu `app.js` belum memiliki Express global error middleware untuk menangani JSON rusak (`SyntaxError`) atau error tak terduga. | Pindahkan `formatUptime()` ke `utils/responseFormatter.js` dan tambahkan `middlewares/errorHandler.js` di `app.js`. |
| 3 | **Observability & Monitoring Performa** | `loggerMiddleware.js` belum menyertakan `X-Request-Id`, belum mencatat structured JSON log, belum menghitung `p50/p95/p99`, dan belum ada endpoint `/health`, `/ready`, serta `/api/metrics`. | Tambahkan `requestIdMiddleware.js`, `services/metrics.service.js`, serta endpoint monitoring `/health`, `/ready`, dan `/api/metrics`. |
| 4 | **E2E, Load Testing, JSDoc & README** | Belum tersedia skrip pengujian E2E HTTP dan load testing (`p50/p95/p99/RPS`), JSDoc belum merata, dan `README.md` masih berhenti di Week 9. | Buat `scripts/e2e-test.js`, `scripts/load-test.js`, lengkapi JSDoc, dan perbarui `README.md`. |

## 3. Rencana Sesi Refactoring Berdasarkan Hasil Review

### Sesi Refactoring 1 — Sentralisasi Validasi & Sanitasi FAQ (Prinsip DRY)
- **Masalah:** Aturan validasi ID (`1..2147483647`) dan validasi/sanitasi payload (`kategori`, `pertanyaan`, `jawaban`) terduplikasi pada `middlewares/validateFaqInput.js`, `services/faq.service.js`, dan `bot/handlers/faq.handler.js`.
- **Tindakan:** Membuat modul tunggal `utils/faqValidator.js` (`validateFaqIdValue` & `validateAndSanitizeFaqPayload`), lalu mendelegasikan middleware Express, shared service, dan handler Telegram ke modul tersebut tanpa mengubah pesan error kontrak API.

### Sesi Refactoring 2 — Ekstraksi Shared Uptime Formatter & Global Error Handler
- **Masalah:** Perhitungan format uptime (`Xj Ym Zs`) ditulis ulang di `controllers/apiController.js` dan `bot/handlers/status.handler.js`. Di samping itu, `app.js` belum memiliki Express global error-handling middleware untuk menangani body JSON rusak (`400`) maupun exception tak terduga (`500`) secara aman tanpa membocorkan token/stack trace.
- **Tindakan:** Mengekstrak `formatUptime()` ke `utils/responseFormatter.js`, memakainya ulang di controller & bot handler, serta menambahkan `middlewares/errorHandler.js` pada akhir rantai middleware `app.js`.

## 4. Baseline Kondisi Awal Sebelum Refactoring

- **Commit Baseline:** `f75dadc` (`Week14(telegram): add live testing screenshots and complete week14 documentation`)
- **Automated Test Baseline (`npm test`):** `19 test files passed`, `133 tests passed`, `0 failed`.
- **Fitur Aktif:** Express MVC, EJS views (`/`, `/login`, `/admin`), PostgreSQL + Sequelize ORM (`faq_akademik`), Hybrid AI (`AIML` + `Google Gemini`), Security Hardening (CSP, validation, sanitization, parameterized query), Telegram Bot Long Polling (`@chatbot_akademika_paw_bot`).
- **Kriteria Penerimaan Pasca-Refactoring:** Seluruh 133 test lama wajib tetap lulus 100%, ditambah unit/integration test baru untuk validator, error handler, request ID, dan monitoring (`/health`, `/ready`, `/api/metrics`), serta E2E dan Load Testing lulus terhadap server lokal.
