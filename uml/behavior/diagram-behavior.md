# Behavioral UML Diagrams — Chatbot Akademika

**Project:** Chatbot Akademika (`PAW-Project-ChatbotAkademika`)  
**Mata Kuliah:** Pengembangan Aplikasi Web (PPAW) — Pertemuan 13  

## Pembagian Penanggung Jawab (PJ) — Diagram Behavior

| No | Jenis Diagram UML | Penanggung Jawab (PJ) | NIM |
| :---: | :--- | :--- | :---: |
| 1 | **Use Case Diagram** | M. Ridho Akbar | `20240140142` |
| 2 | **Sequence Diagram** | Muhammad Fawwaz Naufal Dzulfikar | `20240140122` |
| 3 | **Activity Diagram** | Argy Tata Maulana | `20240140128` |
| 4 | **State Machine Diagram** | Narendra Nabil Putra Wardana | `20240140149` |

---

## 1. Use Case Diagram

> **PJ Diagram:** M. Ridho Akbar (`20240140142`)

```mermaid
flowchart LR
    MHS(["👤 Mahasiswa"])
    ADM(["🛡️ Admin BAAK"])
    GEM(["🤖 Google Gemini AI"])

    subgraph SYS["Sistem Chatbot Akademika"]
        UC1(["Melihat Beranda & Info Akademik"])
        UC2(["Bertanya ke Chatbot AI"])
        UC3(["Memilih Pertanyaan Cepat"])
        UC4(["Login & Logout Admin"])
        UC5(["Mencari Data FAQ"])
        UC6(["Mengelola FAQ (Tambah, Edit, Hapus)"])
    end

    MHS --> UC1
    MHS --> UC2
    MHS --> UC3

    UC2 --> GEM

    ADM --> UC4
    ADM --> UC5
    ADM --> UC6
```

**Poin Penjelasan Singkat:**
- **Mahasiswa** dapat membuka beranda, bertanya langsung ke Chatbot AI, atau memakai tombol Pertanyaan Cepat.
- **Admin BAAK** bertugas login ke dasbor `/admin` untuk mencari serta menambah, mengubah, dan menghapus data FAQ.
- **Google Gemini AI** berperan sebagai layanan AI eksternal yang membantu menjawab pertanyaan mahasiswa berdasarkan data FAQ kampus.

---

## 2. Sequence Diagram

> **PJ Diagram:** Muhammad Fawwaz Naufal Dzulfikar (`20240140122`)

```mermaid
sequenceDiagram
    autonumber
    actor MHS as Mahasiswa
    participant UI as Frontend (EJS)
    participant BE as Backend (Express)
    participant AI as Engine AI (AIML / Gemini)
    participant DB as Database (PostgreSQL)

    MHS->>UI: Ketik pertanyaan & klik Kirim
    UI->>BE: POST /api/chat { message }
    BE->>BE: Validasi input pengguna

    alt Pola cocok di AIML (Layer 1)
        BE->>AI: Cek pola di akademik.aiml
        AI-->>BE: Jawaban cepat AIML
    else Tidak cocok di AIML (Layer 2 Gemini)
        BE->>DB: Ambil data FAQ kampus
        DB-->>BE: Konteks FAQ
        BE->>AI: Kirim pertanyaan + konteks FAQ ke Gemini
        AI-->>BE: Jawaban Google Gemini AI
    end

    BE-->>UI: Response JSON (200 OK)
    UI-->>MHS: Tampilkan jawaban aman di layar chat
```

**Poin Penjelasan Singkat:**
- Pertanyaan dari **Mahasiswa** dikirim oleh Frontend ke endpoint `POST /api/chat` dan divalidasi oleh Backend Express.
- Sistem mengecek **AIML** terlebih dahulu untuk jawaban instan; jika tidak cocok, sistem mengambil konteks FAQ dari **PostgreSQL** lalu meminta jawaban ke **Google Gemini AI**.
- Jawaban dikembalikan dalam format JSON dan ditampilkan secara aman di layar chat.

---

## 3. Activity Diagram

> **PJ Diagram:** Argy Tata Maulana (`20240140128`)

```mermaid
flowchart TD
    START(("Mulai")) --> INPUT["Mahasiswa mengirim pertanyaan chat"]
    INPUT --> VALID{"Apakah input valid?"}

    VALID -- "Tidak" --> ERR["Tampilkan pesan error (HTTP 400)"]
    ERR --> FINISH(("Selesai"))

    VALID -- "Ya" --> AIML{"Cocok dengan pola AIML?"}
    AIML -- "Ya" --> JAWAB_AIML["Gunakan jawaban cepat AIML"]
    AIML -- "Tidak" --> JAWAB_GEMINI["Ambil konteks FAQ PostgreSQL<br/>& minta jawaban Google Gemini AI"]

    JAWAB_AIML --> TAMPIL["Tampilkan balasan & badge sumber di chat"]
    JAWAB_GEMINI --> TAMPIL
    TAMPIL --> FINISH
```

**Poin Penjelasan Singkat:**
- Aktivitas dimulai saat mahasiswa mengirim pertanyaan, lalu dicek validasinya di backend (tidak boleh kosong atau melanggar aturan).
- Jika valid, sistem mengecek apakah pertanyaan ada di pola **AIML**; bila tidak ada, sistem mengambil konteks **PostgreSQL** dan memanggil **Google Gemini AI**.
- Hasil akhirnya ditampilkan sebagai balasan chat lengkap dengan penanda sumbernya (`AIML` atau `Gemini`).

---

## 4. State Machine Diagram

> **PJ Diagram:** Narendra Nabil Putra Wardana (`20240140149`)

```mermaid
stateDiagram-v2
    [*] --> Siap : Halaman dibuka

    Siap --> Validasi : Pesan dikirim
    Validasi --> Ditolak : Input kosong / tidak valid
    Ditolak --> Siap : Pesan error tampil

    Validasi --> CekAIML : Input valid
    CekAIML --> TampilJawaban : Pola AIML cocok
    CekAIML --> ProsesGemini : Pola tidak cocok

    ProsesGemini --> TampilJawaban : Jawaban Gemini + DB siap
    TampilJawaban --> Siap : Balasan tampil di layar
```

**Poin Penjelasan Singkat:**
- Status awal sistem adalah **Siap** menunggu pertanyaan, lalu berpindah ke **Validasi** saat pesan dikirim.
- Jika input tidak valid statusnya menjadi **Ditolak**, sedangkan jika valid lanjut ke **CekAIML** atau **ProsesGemini**.
- Setelah masuk ke status **TampilJawaban**, sistem kembali ke status **Siap** untuk menerima pertanyaan berikutnya.
