# Tugas Week 12 — Implementasi dan Pengujian Keamanan Aplikasi

**Mata Kuliah:** Pengembangan Aplikasi Web (PPAW)  
**Project:** Chatbot Akademika (`PAW-Project-ChatbotAkademika`)  
**Stack:** Express.js, EJS, PostgreSQL + Sequelize ORM, AIML Rule Engine, Google Gemini AI  
**Fokus Pengujian:** Validasi Input Server-Side, Sanitasi Input, HTML Escaping, SQL Injection, dan Cross-Site Scripting (XSS)

---

## Ringkasan Alur Data & Target Pengujian

Pengujian dilakukan langsung pada aplikasi **Chatbot Akademika** di lingkungan lokal (`http://localhost:3000`) pada dua kondisi: **Sebelum Perbaikan** (kode awal sebelum hardening Week 12) dan **Sesudah Perbaikan** (setelah penerapan middleware validasi, sanitasi, escaping, parameterized search, dan HTTP security headers/CSP):

| Aspek Keamanan | Fitur / Endpoint Target | Status Awal → Akhir |
|---|---|---|
| **1. Validasi Input Server-Side** | `POST /api/chat`, `POST /api/faq`, `GET/PUT/DELETE /api/faq/:id` | **Rentan → Aman** |
| **2. Sanitasi Input** | Form Tambah/Edit FAQ di `/admin` (`POST /api/faq`, `PUT /api/faq/:id`) | **Rentan → Aman** |
| **3. HTML Escaping (`<%= %>` vs `<%- %>`)** | Output query pencarian `/admin?search=...` & serialisasi JSON di `views/index.ejs` | **Rentan (pada `<%- %>`) → Aman (`<%= %>`)** |
| **4. SQL Injection** | Parameter ID `/api/faq/:id` & pencarian database PostgreSQL (`/admin?search=...`, `GET /api/faq?search=...`) | **Error Leak (`500`) → Aman (`400` & Parameterized)** |
| **5. Cross-Site Scripting (XSS)** | Fitur **Chat AI Assistant** (`/` `#chat-demo`, `POST /api/chat`) & HTTP Security Headers (`CSP`) | **Aman di Chat, Tanpa CSP → Aman + CSP & Hardened** |

---

## 1. Validasi Input Server-Side

### Skenario & Perbandingan Hasil (Sebelum vs Sesudah Perbaikan)

Pengujian dilakukan langsung ke backend (melewati atribut HTML `required` / `maxlength` pada frontend):

| Skenario Uji | Endpoint & Payload | Hasil Sebelum Perbaikan | Hasil Sesudah Perbaikan |
|---|---|---|---|
| **Angka sangat besar** | `GET /api/faq/99999999999999999999` | **RENTAN (`500`)** — Error PostgreSQL bocor: `value "99999999999999999999" is out of range for type integer` | **AMAN (`400`)** — Ditolak `validateFaqId`: *"Parameter ID FAQ di luar batas yang diizinkan (1 - 2147483647)."* |
| **Kurang satu field** | `POST /api/faq` tanpa field `jawaban` | **AMAN (`400`)** — Ditolak dengan pesan field wajib diisi | **AMAN (`400`)** — Ditolak sebelum menyentuh database |
| **Tipe data tidak sesuai** | `POST /api/faq` dengan `{ kategori: 1234567890, pertanyaan: 99999, jawaban: true }` | **RENTAN (`201`)** — Data angka/boolean **tersimpan ke database**! | **AMAN (`400`)** — Ditolak `validateFaqBody`: *"Field kategori, pertanyaan, dan jawaban harus bertipe teks (string)."* |
| **Input kosong / spasi saja** | `POST /api/faq` dengan `{ kategori: "   ", pertanyaan: "   ", jawaban: "   " }` | **RENTAN (`500`)** — Memicu Sequelize `Validation error` (status 500) | **AMAN (`400`)** — Ditolak `validateFaqBody` sebelum mencapai DB |
| **Input chat kosong** | `POST /api/chat` dengan `{ message: "" }` | **AMAN (`400`)** — Ditolak `validateChatInput`: *"Pesan chat tidak boleh kosong."* | **AMAN (`400`)** — Tetap ditolak konsisten |

### Bukti Screenshot — Skenario A: Angka Sangat Besar (`99999999999999999999`)

| Sebelum Perbaikan (**RENTAN — HTTP 500 DB Error Leak**) | Sesudah Perbaikan (**AMAN — HTTP 400 Bad Request**) |
|---|---|
| ![Validasi ID Overflow Sebelum](images/week12-01a-validasi-before-id-overflow.png) | ![Validasi ID Overflow Sesudah](images/week12-01b-validasi-after-id-overflow.png) |

### Bukti Screenshot — Skenario B: Tipe Data Tidak Sesuai (`number` & `boolean`)

Sebelum perbaikan, payload `{ kategori: 1234567890, pertanyaan: 99999, jawaban: true }` lolos (`201 Created`) dan masuk ke tabel `/admin` (`#18`). Sesudah perbaikan, payload yang sama langsung ditolak **`400 Bad Request`** oleh `validateFaqBody` (`"Field kategori, pertanyaan, dan jawaban harus bertipe teks (string)."`) sehingga **tidak masuk ke database** (tabel `/admin` tetap 11 data bersih mulai dari `#12`):

| Sebelum Perbaikan (**RENTAN — Row `#18` `1234567890` / `99999` / `true` Masuk ke `/admin`**) | Sesudah Perbaikan (**AMAN — Ditolak `400`, Tabel `/admin` Tetap 11 Data Bersih**) |
|---|---|
| ![Tipe Data Salah di Tabel Admin Sebelum](images/week12-01c-validasi-before-admin-table.png) | ![Tabel Admin Bersih Sesudah Validasi](images/week12-01d-validasi-after-admin-table.png) |

### Bukti Screenshot — Skenario C: Input Kosong (`POST /api/chat`)

Pengiriman payload `{ message: "" }` pada `POST /api/chat` ditolak konsisten oleh middleware `validateChatInput` dengan **`400 Error`**:

![Validasi Input Kosong Chat](images/week12-01e-validasi-chat-empty.png)

### Analisis Singkat
- **Payload:** Angka melebihi batas 32-bit integer (`99999999999999999999`), tipe data salah (`number`/`boolean`), string spasi saja (`"   "`), kurang satu field, dan string kosong `""`.
- **Hasil & Alasan:** Sebelum perbaikan, `apiController.js` hanya memeriksa `if (!kategori || !pertanyaan || !jawaban)` tanpa mengecek tipe data maupun rentang ID, sehingga angka/boolean dikonversi otomatis dan tersimpan ke PostgreSQL (`#18`), serta angka besar memicu crash query integer PostgreSQL (`500`). Setelah ditambahkan middleware `middlewares/validateFaqInput.js` (`validateFaqId` & `validateFaqBody`), seluruh data tidak valid ditolak `400 Bad Request` di sisi server meskipun validasi frontend dilewati.

---

## 2. Sanitasi Input (Input Sanitization)

### Skenario & Perbandingan Sebelum vs Sesudah Sanitasi

Pengujian mengirim input yang secara aturan dianggap terisi tetapi memiliki spasi berlebih di awal/akhir dan markup HTML ke `POST /api/faq`:

| Field | Payload Input Mentah | Tersimpan Sebelum Perbaikan (`#19`) | Tersimpan Sesudah Perbaikan (`#20`) |
|---|---|---|---|
| `kategori` | `"  Uji Sanitasi  "` | `"  Uji Sanitasi  "` *(spasi awal & akhir ikut tersimpan)* | `"Uji Sanitasi"` *(spasi di-trim bersih)* |
| `pertanyaan` | `"  Rizki Ramadan  "` | `"  Rizki Ramadan  "` *(spasi awal & akhir ikut tersimpan)* | `"Rizki Ramadan"` *(spasi di-trim bersih)* |
| `jawaban` | `"<b>tes</b>"` | `"<b>tes</b>"` *(tag HTML mentah ikut tersimpan)* | `"tes"` *(tag HTML dihapus, makna teks tetap utuh)* |

### Bukti Screenshot — Data di Database (JSON Response `/api/faq/:id`)

| Sebelum Perbaikan (`/api/faq/19` — Spasi & `<b>` Tersimpan Mentah) | Sesudah Perbaikan (`/api/faq/20` — Bersih Tersanitasi) |
|---|---|
| ![Sanitasi JSON Sebelum](images/week12-02a-sanitasi-before-json.png) | ![Sanitasi JSON Sesudah](images/week12-02b-sanitasi-after-json.png) |

### Bukti Screenshot — Tampilan pada Tabel Dasbor Admin (`/admin`)

| Sebelum Perbaikan (`#17` — Tag `<b>tes</b>` Muncul Mentah) | Sesudah Perbaikan (`#20` — Tampil Bersih `tes`, Payload Invalid Ditolak) |
|---|---|
| ![Sanitasi Tabel Sebelum](images/week12-02c-sanitasi-before-table.png) | ![Sanitasi Tabel Sesudah](images/week12-02d-sanitasi-after-table.png) |

### Analisis Singkat
- **Payload:** `"  Uji Sanitasi  "`, `"  Rizki Ramadan  "`, dan `"<b>tes</b>"`.
- **Hasil & Alasan:** Sebelum perbaikan, backend sama sekali belum melakukan sanitasi sehingga spasi di awal/akhir (`"  Rizki Ramadan  "`) dan tag HTML (`"<b>tes</b>"`) tersimpan mentah di PostgreSQL ketika frontend dilewati. Setelah mengimplementasikan `sanitizeText()` di `utils/sanitizer.js` (menghapus blok `<script>`/`<style>`, membersihkan tag HTML, menghapus karakter kontrol ASCII, dan melakukan `.trim()`), data yang masuk ke PostgreSQL menjadi bersih tanpa mengubah makna input yang valid. Status saat ini **AMAN**.

---

## 3. HTML Escaping (`<%= %>` vs `<%- %>`)

Pengujian dilakukan pada halaman `/admin?search=...` untuk membandingkan output EJS **Raw HTML (`<%- searchQuery %>` — kondisi rentan)** dan **Auto-Escape (`<%= searchQuery %>` — kondisi aman)** menggunakan dua payload:
1. `<b>apa gitu</b>`
2. `<img src=x onerror=alert(1)>`

### Perbandingan Payload 1: `<b>apa gitu</b>`

| Raw HTML (`<%- searchQuery %>`) — **RENTAN** | Auto-Escape (`<%= searchQuery %>`) — **AMAN** |
|---|---|
| ![Raw HTML Bold](images/week12-03a-escaping-raw-bold.png) | ![Auto-Escape Bold](images/week12-03b-escaping-safe-bold.png) |
| Browser memproses `<b>` sebagai **elemen HTML aktif** sehingga tulisan menjadi tebal dan tag tidak terlihat. | EJS mengubah karakter HTML menjadi `&lt;b&gt;apa gitu&lt;/b&gt;` sehingga tag ditampilkan aman sebagai **teks biasa**. |

### Perbandingan Payload 2: `<img src=x onerror=alert(1)>`

| Raw HTML (`<%- searchQuery %>`) — **RENTAN (XSS Tereksekusi)** | Auto-Escape (`<%= searchQuery %>`) — **AMAN** |
|---|---|
| ![Raw HTML Img](images/week12-03c-escaping-raw-img.png) | ![Auto-Escape Img](images/week12-03d-escaping-safe-img.png) |
| Browser mem-parsing elemen `<img src="x">` (gagal dimuat → ikon gambar rusak) dan **mengeksekusi JavaScript `onerror=alert(1)`**! | Seluruh payload di-escape menjadi teks biasa. Tidak ada elemen gambar yang diproses dan **`alert(1)` tidak tereksekusi**. |

### Perbaikan pada `views/index.ejs` & `views/admin.ejs`
Selain memastikan `views/admin.ejs` menggunakan `<%= %>`, audit kode juga menemukan `<%- JSON.stringify(faqs) %>` di dalam blok `<script>` pada `views/index.ejs` yang rawan *script-breakout* jika data mengandung `</script>`. Bagian tersebut telah diamankan dengan fungsi `escapeForScriptJson(faqs)` yang mengubah `<`, `>`, `&`, `U+2028`, dan `U+2029` menjadi Unicode escape (`\u003c`).

### Analisis Singkat
- **Payload:** `<b>apa gitu</b>` dan `<img src=x onerror=alert(1)>`.
- **Hasil & Alasan:** Penggunaan `<%- %>` merender string pengguna sebagai HTML mentah sehingga event handler berbahaya seperti `onerror=alert(1)` langsung dijalankan browser (*Reflected XSS*). Sebaliknya, `<%= %>` melakukan HTML entity encoding secara otomatis sehingga browser memperlakukan input murni sebagai teks. Oleh sebab itu, seluruh output dari input pengguna wajib memakai auto-escape (`<%= %>`) secara default.

---

## 4. SQL Injection

### Skenario & Perbandingan Hasil (Sebelum vs Sesudah Perbaikan)

Pengujian dilakukan menggunakan payload `' OR '1'='1` pada parameter endpoint `/api/faq/:id` serta fitur pencarian database PostgreSQL di `/admin?search=...` dan `GET /api/faq?search=...`:

1. **Pada Endpoint `/api/faq/' OR '1'='1`:**
   - **Sebelum Perbaikan:** Mengembalikan **`500 Internal Server Error`** dan membocorkan pesan error internal PostgreSQL (`invalid input syntax for type integer: "' OR '1'='1"`).
   - **Sesudah Perbaikan:** Ditolak rapi dengan **`400 Bad Request`** oleh middleware `validateFaqId` sebelum mencapai query database.

| Sebelum Perbaikan (`500` PostgreSQL Syntax Error Leak) | Sesudah Perbaikan (`400` Ditolak Middleware Validasi) |
|---|---|
| ![SQLi ID Sebelum](images/week12-04a-sqli-before-id.png) | ![SQLi ID Sesudah](images/week12-04b-sqli-after-id.png) |

2. **Pada Fitur Pencarian Database PostgreSQL (`/admin?search=' OR '1'='1` & `GET /api/faq?search=' OR '1'='1`):**
   - `FaqModel.search()` di `models/faqModel.js` menggunakan **Sequelize Parameterized Query (`Op.iLike`)**, menghasilkan prepared statement:
     ```sql
     SELECT id, kategori, pertanyaan, jawaban, created_at
     FROM "faq_akademik"
     WHERE ("kategori" ILIKE $1 OR "pertanyaan" ILIKE $1 OR "jawaban" ILIKE $1)
     ORDER BY "id" DESC;
     -- Parameter terikat: $1 = "%' OR '1'='1%"
     ```
   - Karena tidak ada FAQ yang mengandung teks literal `' OR '1'='1`, sistem menampilkan **`(0 data ditemukan)`** dan tabel kosong (tidak membocorkan seluruh isi tabel):

![Pengujian SQL Injection pada Pencarian Database](images/week12-04c-sqli-db-search.png)

### Analisis Singkat
- **Payload:** `' OR '1'='1`
- **Hasil & Alasan:** **AMAN**. Payload tidak dapat memanipulasi kondisi `WHERE` menjadi selalu `TRUE` karena Sequelize ORM memisahkan struktur perintah SQL dari nilai input pengguna menggunakan parameter binding (`$1`). Karakter kutip tunggal (`'`) diperlakukan murni sebagai data teks pencarian biasa, serta kebocoran pesan error PostgreSQL pada parameter `:id` telah ditutup oleh `validateFaqId`.

---

## 5. Cross-Site Scripting (XSS) & Content Security Policy (CSP)

### Skenario & Hasil Pengujian

Pengujian dilakukan pada kolom **Chat AI Assistant** di halaman utama (`http://localhost:3000/#chat-demo`) dengan mengirim payload:
```html
<script>alert('XSS dari ' + document.cookie)</script>
```

### Bukti Screenshot Pengujian pada Chat AI (Google Gemini AI)

![Pengujian XSS pada Chat AI](images/week12-05-xss-chat-gemini.png)

### Pengerasan Tambahan (HTTP Security Headers / CSP & Template Hardening)

Fitur Chat AI sudah aman sejak awal melalui `escapeHtml()` pada pesan pengguna maupun balasan Gemini AI. Pada Week 12 ditambahkan perlindungan berlapis (*Defense in Depth*) di balik layar:
- **Sebelum Perbaikan:** Header `Content-Security-Policy` belum tersedia, serta masih terdapat `<%- JSON.stringify(faqs) %>` di `<script>` dan atribut `onclick` inline pada `views/index.ejs`.
- **Sesudah Perbaikan (`middlewares/securityHeaders.js` & `views/index.ejs`):**
  - `Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://unpkg.com; ...; object-src 'none'; frame-ancestors 'none'; base-uri 'self'`
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, dan `Referrer-Policy: strict-origin-when-cross-origin`
  - Serialisasi data FAQ diamankan dengan `escapeForScriptJson()` dan tombol shortcut pertanyaan diubah menggunakan atribut `data-question`.

### Analisis Singkat
- **Payload:** `<script>alert('XSS dari ' + document.cookie)</script>`
- **Hasil & Alasan:** **AMAN**. Baik pesan pengguna maupun respons dari Chat AI tidak mengeksekusi `<script>` di browser dan hanya menampilkannya sebagai teks biasa karena fungsi `appendChatMessage()` dan `formatAiResponse()` pada `views/index.ejs` melakukan HTML escaping terlebih dahulu melalui `escapeHtml()`. Sebagai pengerasan tambahan (*Defense in Depth*), celah potensial *attribute breakout* pada tombol shortcut pertanyaan (`onclick`) telah diganti menjadi `data-question`, injeksi JSON `<script>` diamankan dengan `escapeForScriptJson()`, dan middleware `middlewares/securityHeaders.js` kini menerapkan **Content Security Policy (CSP)** di seluruh rute aplikasi.

---

## 6. Ringkasan Perbaikan & Verifikasi Automated Testing

| File yang Ditambahkan / Diperbarui | Tujuan Keamanan |
|---|---|
| `utils/sanitizer.js` | Sanitasi teks (`trim`, strip tag HTML/script) & `escapeForScriptJson` untuk mencegah script-breakout |
| `middlewares/validateFaqInput.js` | Validasi server-side ketat untuk parameter `:id` (integer 32-bit) dan body FAQ (tipe string, panjang, sanitasi) |
| `middlewares/securityHeaders.js` | Menambahkan `Content-Security-Policy (CSP)`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` |
| `models/faqModel.js`, `controllers/apiController.js`, `controllers/viewController.js` | Pencarian database berbasis Sequelize parameterized query (`Op.iLike`) yang aman dari SQL Injection |
| `views/index.ejs`, `views/admin.ejs` | Perbaikan `<%- JSON.stringify(faqs) %>` & `onclick` breakout, serta form pencarian DB dengan auto-escape `<%= %>` |
| `tests/integration/security.test.js` | 11 automated security test case yang menguji kelima aspek keamanan |

Seluruh pengujian otomatis (`npm test`) telah dijalankan ulang dengan hasil **15/15 file test lulus (108 test case lulus, 0 gagal)**.
