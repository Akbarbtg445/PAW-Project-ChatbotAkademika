# Structural UML Diagrams — Chatbot Akademika

**Project:** Chatbot Akademika (`PAW-Project-ChatbotAkademika`)  
**Mata Kuliah:** Pengembangan Aplikasi Web (PPAW) — Pertemuan 13  

## Pembagian Penanggung Jawab (PJ) — Diagram Structural

| No | Jenis Diagram UML | Penanggung Jawab (PJ) | NIM |
| :---: | :--- | :--- | :---: |
| 5 | **Class Diagram** | Risma Mutia Dewi | `20240140135` |
| 6 | **Component Diagram** | Dimas Prastyo Aditama | `20240140114` |
| 7 | **Deployment & ER Diagram** | M. Wafa Rozanu | `20240140115` |

---

## 5. Class Diagram

> **PJ Diagram:** Risma Mutia Dewi (`20240140135`)

```mermaid
classDiagram
    class ViewController {
        +renderHome()
        +renderLogin()
        +renderAdmin()
    }

    class ApiController {
        +getStatus()
        +getAllFaq()
        +createFaq()
        +updateFaq()
        +deleteFaq()
    }

    class ChatController {
        +handleChat()
    }

    class AimlService {
        +loadAiml()
        +findMatch(message)
    }

    class GeminiService {
        +getKnowledgeContext()
        +generateReply(message)
    }

    class FaqModel {
        +getAll()
        +search(keyword)
        +create(data)
        +update(id, data)
        +delete(id)
    }

    class Faq {
        +int id
        +string kategori
        +string pertanyaan
        +string jawaban
        +date created_at
    }

    ViewController --> FaqModel : membaca FAQ
    ApiController --> FaqModel : CRUD FAQ
    ChatController --> AimlService : Layer 1
    ChatController --> GeminiService : Layer 2
    GeminiService --> FaqModel : ambil konteks
    FaqModel --> Faq : mengelola tabel
```

**Poin Penjelasan Singkat:**
- Aplikasi dibagi sesuai pola **MVC**: tiga Controller (`ViewController`, `ApiController`, `ChatController`) menangani tampilan web, CRUD API, dan chat AI.
- `ChatController` terhubung ke dua layanan AI, yaitu `AimlService` (Layer 1) dan `GeminiService` (Layer 2).
- Seluruh kebutuhan data FAQ dikelola melalui `FaqModel` yang memetakan entitas `Faq` di PostgreSQL.

---

## 6. Component Diagram

> **PJ Diagram:** Dimas Prastyo Aditama (`20240140114`)

```mermaid
flowchart LR
    UI["Frontend EJS<br/>(index, login, admin)"]
    MW["Middleware Keamanan<br/>(Validasi, Sanitasi, CSP)"]
    CTRL["Controller Express<br/>(View, API, Chat)"]
    AI["Service AI Hybrid<br/>(AIML & Gemini)"]
    ORM["Model Sequelize<br/>(FaqModel)"]
    DB[("Database PostgreSQL<br/>(faq_akademik)")]

    UI --> MW --> CTRL
    CTRL --> AI
    CTRL --> ORM
    AI --> ORM
    ORM --> DB
```

**Poin Penjelasan Singkat:**
- Setiap request dari **Frontend EJS** melewati **Middleware Keamanan** terlebih dahulu sebelum masuk ke **Controller Express**.
- Controller meneruskan permintaan chat ke **Service AI Hybrid** dan permintaan data ke **Model Sequelize**.
- Baik Controller maupun Service AI mengambil data basis pengetahuan dari **Database PostgreSQL**.

---

## 7. Deployment Diagram & ER Diagram (ERD)

> **PJ Diagram:** M. Wafa Rozanu (`20240140115`)

### 7A. Deployment Diagram

```mermaid
flowchart LR
    CLIENT["💻 Web Browser<br/>(Mahasiswa & Admin)"]
    SERVER["🖥️ Express.js Server<br/>(Node.js - Port 3000)"]
    PG[("🗄️ PostgreSQL<br/>(Port 5432)")]
    CLOUD["☁️ Google Gemini API<br/>(Cloud Service)"]

    CLIENT -- "HTTP (Port 3000)" --> SERVER
    SERVER -- "SQL (Port 5432)" --> PG
    SERVER -- "HTTPS API" --> CLOUD
```

### 7B. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    ADMIN_BAAK ||--o{ FAQ_AKADEMIK : "mengelola"

    ADMIN_BAAK {
        string username "Akun staf BAAK"
        string role "Admin pengelola FAQ"
    }

    FAQ_AKADEMIK {
        int id PK "Primary Key"
        varchar kategori "Kategori topik (KRS, UKT, dll)"
        text pertanyaan "Pertanyaan mahasiswa"
        text jawaban "Jawaban resmi kampus"
        timestamp created_at "Waktu data dibuat"
    }
```

**Poin Penjelasan Singkat:**
- **Deployment:** Pengguna mengakses server **Express.js (Port 3000)** lewat browser, lalu server terhubung ke **PostgreSQL (Port 5432)** dan **Google Gemini API**.
- **ERD:** Admin BAAK mengelola tabel utama `faq_akademik` yang menyimpan `id`, `kategori`, `pertanyaan`, `jawaban`, dan `created_at`.
