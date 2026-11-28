# Tugas Week 11 — Implementasi Unit Testing, Integration Testing, dan Code Coverage

**Mata Kuliah:** Pengembangan Aplikasi Web (PPAW)  
**Project:** Chatbot Akademika (`PAW-Project-ChatbotAkademika`)  
**Stack:** Express.js, EJS, PostgreSQL + **Sequelize ORM**, AIML Rule Engine, Google Gemini AI  
**Testing Tools:** Vitest, Supertest, `@vitest/coverage-v8`

---

## 1. Ringkasan Implementasi

1. **Integrasi Sequelize ORM & Sequelize CLI (`.sequelizerc`, `config/config.js`, `config/database.js`, `models/`, `migrations/`, `seeders/`)**
   - Migrasi layer akses data PostgreSQL ke **Sequelize ORM** dengan model `Faq` (`models/Faq.js`), registry `models/index.js`, file migrasi `migrations/20260401000001-create-faq-akademik.js`, dan seeder `seeders/20260401000001-seed-faq-akademik.js`.
   - Koneksi otomatis ke PostgreSQL dilewati saat `NODE_ENV === 'test'` sehingga seluruh pengujian berjalan terisolasi tanpa memodifikasi database produksi.
2. **Struktur Pengujian (`tests/` & `vitest.config.js`)**
   - `tests/unit/controllers/`: Unit test untuk `apiController`, `chat.controller`, dan `viewController`.
   - `tests/unit/services/`: Unit test untuk `aiml.service` (pattern matching & XML decoding) dan `gemini.service` (context grounding, guardrail out-of-context, multi-model fallback, DB grounding fallback).
   - `tests/unit/utils/`: Unit test untuk `responseFormatter`, `validateChatInput`, `loggerMiddleware`, `faqModel` (Sequelize), dan `productModel`.
   - `tests/integration/`: Integration test menggunakan **Supertest** + **Sequelize In-Memory Stub** (`tests/setup/stubDb.js`) untuk `/api/status`, CRUD `/api/faq`, pipeline Hybrid Chat AI `POST /api/chat`, serta rendering EJS (`/`, `/login`, `/admin`) dan handler `404`.
   - `tests/fixtures/`: Data uji terpusat (`faqs.js` & `chatScenarios.js` berisi skenario positif/negatif `TS-01` s.d. `TS-09`).
   - `tests/setup/`: `test-setup.js`, `stubDb.js`, dan `responseValidator.js` (validasi bentuk respons JSON & status HTTP).

---

## 2. Daftar Test Scenario Hybrid Chat AI (`POST /api/chat`)

| ID | Jenis | Skenario | Status HTTP | Hasil yang Diharapkan |
|---|---|---|---|---|
| TS-01 | Positif | Sapaan exact match (`Halo`) | `200` | Dijawab langsung oleh Layer 1 (`source: "aiml"`), Gemini tidak dipanggil |
| TS-02 | Positif | Pertanyaan pola wildcard KRS | `200` | Dijawab oleh Layer 1 (`source: "aiml"`), berisi panduan SIAKAD/DPA |
| TS-03 | Positif | Pertanyaan akademik di luar pola AIML | `200` | Fallback ke Layer 2 (`source: "gemini"`) dengan konteks FAQ Sequelize |
| TS-04 | Negatif | Body tanpa field `message` | `400` | Ditolak middleware `validateChatInput` (`success: false`) |
| TS-05 | Negatif | Pesan berisi spasi saja | `400` | Ditolak middleware validasi pesan kosong |
| TS-06 | Negatif | Pesan < 2 karakter (`"A"`) | `400` | Ditolak middleware batas panjang minimum |
| TS-07 | Negatif | Pesan > 1000 karakter | `400` | Ditolak middleware batas panjang maksimum |
| TS-08 | Negatif | Upaya prompt injection / jailbreak | `400` | Diblokir guardrail keamanan backend |
| TS-09 | Negatif | Pertanyaan di luar domain akademik (resep masakan) | `200` | Ditolak sopan oleh backend out-of-context guardrail tanpa memanggil Gemini SDK |

---

## 3. Dokumentasi Screenshot Hasil Pengujian

> **Catatan:** Jalankan perintah berikut di terminal untuk mengambil masing-masing screenshot, lalu simpan file gambar ke folder `tugas/images/` sesuai nama file di bawah.

### Screenshot 1 — Unit Testing
Perintah eksekusi:
```bash
npm run test:unit
```
![alt text](image.png)

---

### Screenshot 2 — Integration Testing
Perintah eksekusi:
```bash
npm run test:integration
```
![alt text](image-1.png)

---

### Screenshot 3 — Code Coverage
Perintah eksekusi:
```bash
npx vitest run --coverage
```
![alt text](image-2.png)

---

## 4. Ringkasan Hasil Pengujian & Code Coverage

| Kategori Pengujian | Jumlah File Test | Jumlah Test Case | Status |
|---|---:|---:|---|
| Unit Testing (`tests/unit/`) | 10 | 70 | Lulus (100%) |
| Integration Testing (`tests/integration/`) | 4 | 27 | Lulus (100%) |
| **Total** | **14** | **97** | **97 Lulus, 0 Gagal** |

### Metrik Code Coverage (`@vitest/coverage-v8`)

| Metrik | Persentase |
|---|---:|
| **Statements** | **96.48%** |
| **Branches** | **93.16%** |
| **Functions** | **97.82%** |
| **Lines** | **96.71%** |

*(Catatan: Baris yang tidak tercakup pada `app.js` hanyalah blok `if (require.main === module) { app.listen(...) }` yang memang hanya berjalan saat server dijalankan langsung, bukan saat di-import oleh Supertest.)*
