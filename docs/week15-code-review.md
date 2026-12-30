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
