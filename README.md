<div align="center">

<img src="public/Bakrie%20University.png" alt="Logo Universitas Bakrie" width="84" />

# RemindU — MVP

**Aplikasi web e-learning mahasiswa dengan pengingat tugas otomatis (H-3 & H-1) via Web & Telegram Bot, ruang dosen, serta Dashboard BI berbasis AI.**

<p>
  <a href="https://remindu-app-beta.vercel.app"><strong>🌐 Live Demo</strong></a> •
  <a href="#-akun-demo"><strong>🔑 Akun Demo</strong></a> •
  <a href="#-mulai-cepat-lokal"><strong>🚀 Mulai Cepat</strong></a> •
  <a href="#-dashboard-bi"><strong>📊 Dashboard BI</strong></a> •
  <a href="#-deploy--operasional"><strong>☁️ Deploy</strong></a>
</p>

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-Postgres-00E599?style=flat-square&logo=postgresql&logoColor=black)
![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F?style=flat-square&logo=drizzle&logoColor=black)
![Telegram](https://img.shields.io/badge/Telegram-Bot_API-26A5E4?style=flat-square&logo=telegram&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)
![XGBoost](https://img.shields.io/badge/XGBoost-Model-EB6E2A?style=flat-square)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel)

</div>

---

> **Catatan:** RemindU adalah **MVP proyek tugas kuliah** yang menggunakan **data simulasi** (zona waktu `Asia/Jakarta` / WIB). Bukan portal resmi Universitas Bakrie. Semua akun, nama, dan data di dalamnya adalah fiktif.

## 📖 Daftar Isi

- [✨ Fitur Utama](#-fitur-utama)
- [🧭 Arsitektur](#-arsitektur)
- [🔑 Akun Demo](#-akun-demo)
- [🎯 Coba Demo 5 Menit](#-coba-demo-5-menit)
- [🚀 Mulai Cepat (Lokal)](#-mulai-cepat-lokal)
- [🔐 Variabel Lingkungan](#-variabel-lingkungan)
- [☁️ Deploy & Operasional](#-deploy--operasional)
- [📊 Dashboard BI](#-dashboard-bi)
- [🔔 Cara Kerja Pengingat](#-cara-kerja-pengingat)
- [🗂 Struktur Proyek](#-struktur-proyek)
- [🛡 Keamanan & Privasi](#-keamanan--privasi)
- [📌 Catatan & Batasan](#-catatan--batasan)

---

## ✨ Fitur Utama

### 🎓 Ruang Mahasiswa (`/dashboard`)

- **Ringkasan tugas** — 4 kartu status (total terbit, belum dikumpulkan, lewat tenggat, sudah dikumpulkan) plus progress bar pengumpulan.
- **Pengingat dalam aplikasi** — daftar notifikasi H-3/H-1 terbaru lengkap dengan judul tugas, mata kuliah, tenggat, dan waktu pembuatan.
- **Daftar tugas** (`/dashboard/tugas`) — filter status, filter mata kuliah, pencarian judul/jenis/kode MK, dan chip jumlah per status.
- **Detail tugas** (`/dashboard/tugas/[idPenugasan]`) — rincian tugas, status pengumpulan, **unggah berkas maks. 2 MB** (PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, TXT, ZIP, PNG, JPG/JPEG), riwayat percobaan, serta status kirim pengingat per kanal.
- **Aturan pengumpulan** — unggah hanya sekali (terkunci setelah *Berhasil*), tetapi pengumpulan setelah tenggat tetap dicatat sebagai *Terlambat dikumpulkan*.
- **Profil & Telegram** (`/dashboard/profil`) — buat kode tautan sekali pakai (10 karakter, berlaku 15 menit), tombol deep link `t.me/<bot>?start=<kode>`, dan putuskan tautan kapan saja.

### 👨‍🏫 Ruang Dosen (`/dosen`)

- **Terbitkan tugas baru** — pilih kelas yang diampu, mata kuliah, jenis, judul, tenggat (WIB), dan estimasi jam. Tugas dibuat **atomik** untuk seluruh 21 mahasiswa di kelas tersebut sekaligus (ID tugas berformat `B####`).
- **Pantau pengumpulan** — daftar tugas terbit beserta jumlah mahasiswa yang sudah mengumpulkan (dihitung *as-of* waktu aplikasi).
- **Jalankan Pengingat Sekarang** — tombol demo untuk memicu siklus pengingat H-3/H-1 yang sama dengan cron (idempoten), tanpa menunggu jadwal harian.

### 🔔 Pengingat Otomatis H-3 / H-1 & Telegram Bot

- **Cron harian Vercel** (`0 1 * * *` UTC = **08.00 WIB**) ke `/api/cron/pengingat`, dilindungi `CRON_SECRET`.
- **Jendela waktu saling eksklusif** — H-3 saat sisa `24 jam < sisa ≤ 72 jam`, H-1 saat `0 < sisa ≤ 24 jam`; hanya untuk tugas yang sudah terbit, belum lewat tenggat, dan belum ada pengumpulan *Berhasil*.
- **Idempoten & anti-duplikat** — kunci unik `(id_penugasan, jenis)` untuk notifikasi dan `(id_notifikasi, kanal)` untuk outbox; aman dijalankan berulang/bersamaan.
- **Dua kanal** — `dalam_aplikasi` (selalu tercatat) dan `telegram` (dikirim via Bot API bila akun tertaut, retry maksimal 3× untuk galat sementara, gagal permanen tidak diulang, `dilewati` bila token bot belum diatur).
- **Webhook Telegram** (`/api/telegram/webhook`) — memverifikasi `X-Telegram-Bot-Api-Secret-Token`, memproses `/start <kode>` di chat privat untuk menautkan akun.

### 📊 Dashboard BI Admin (`/admin`)

Masuk dengan **Google Sign-In** (allowlist email), terpisah dari akun mahasiswa/dosen.

- **Ringkasan Sistem** — KPI (tepat waktu, terlambat, belum masuk, R² XGBoost), filter rentang tanggal & ID tugas, **drill-down tahun → bulan → tanggal**, grafik batang, diagram donat status interaktif, dan riwayat pengingat/unggahan gagal.
- **Ringkasan Cerita** — data storytelling: ketepatan waktu menurun seiring banyaknya tugas lain; disertai usulan tindakan.
- **Daftar Penugasan** — tabel semua penugasan dengan filter status, pencarian, dan paginasi 50 baris.
- **Asisten BI** — chatbot berbasis **Google Gemini** yang menjawab hanya dari data dashboard (angka dihitung di server, jawaban dibatasi skema JSON `relevan`/`jawaban`, suhu 0), sadar filter halaman, dan bisa menyorot diagram donat lewat perintah teks.
- **Analitik & Model** — evaluasi model **XGBoost** prediksi jam sampai unggahan berhasil: MAE, RMSE, MAPE, R², scatter aktual vs prediksi, galat terbesar, dan data demo tanpa aktual.
- **Kelas** — perbandingan persentase tepat waktu per kelas, tanpa identitas mahasiswa.

> 💡 **Tips interaktif:** di `/admin`, coba ketik ke Chatbot: *"Tampilkan diagram donat yang terlambat"* atau *"Kelas mana yang paling banyak belum masuk?"*

---

## 🧭 Arsitektur

```mermaid
flowchart LR
    subgraph Klien["👥 Pengguna"]
        M["Mahasiswa"]
        D["Dosen"]
        A["Admin BI"]
    end

    subgraph App["⚡ Next.js 16 · App Router + Server Actions"]
        Auth["Auth<br/>Sesi HMAC · Google OAuth"]
        Mhs["Ruang Mahasiswa<br/>/dashboard"]
        Dsn["Ruang Dosen<br/>/dosen"]
        Bi["Dashboard BI<br/>/admin"]
        Cron["/api/cron/pengingat"]
        Hook["/api/telegram/webhook"]
    end

    DB[("Neon Postgres<br/>schema remindu")]
    TG["Telegram Bot API"]
    GM["Google Gemini API"]

    M --> Auth --> Mhs --> DB
    D --> Auth --> Dsn --> DB
    A --> Auth --> Bi --> DB
    Bi --> GM
    Cron --> DB
    Cron --> TG
    TG --> Hook --> DB
```

| Lapisan | Teknologi |
| :--- | :--- |
| Framework | Next.js **16** (App Router, Server Actions, Cache Components) + React 19 |
| Bahasa | TypeScript 5 (strict), Node.js `24.x` |
| UI | Tailwind CSS v4, `lucide-react` |
| Database | Neon Postgres (serverless) + Drizzle ORM |
| Autentikasi | Cookie sesi HMAC-SHA256 (`remindu_sesi`, 8 jam) — mahasiswa/dosen; Google OAuth 2.0 — admin BI |
| Notifikasi | Vercel Cron + Telegram Bot API (tanpa pustaka tambahan) |
| AI & ML | Google Gemini API (Asisten BI) + XGBoost (evaluasi model, script Python) |
| Hosting | Vercel (`sin1` / Singapore) |

<details>
<summary><b>📍 Daftar Lengkap Rute Aplikasi</b></summary>
<br>

| Rute | Akses | Fungsi |
| :--- | :--- | :--- |
| `/` | Publik | Landing page statis MVP |
| `/login` | Publik | Form masuk mahasiswa/dosen + tombol Google (dashboard BI) |
| `/cek-koneksi` | Publik | Diagnostik koneksi database & waktu aplikasi |
| `/dashboard` | Mahasiswa | Ringkasan tugas, progres, pengingat terbaru, pengumpulan terbaru |
| `/dashboard/tugas` | Mahasiswa | Daftar seluruh tugas + filter status/MK/pencarian |
| `/dashboard/tugas/[idPenugasan]` | Mahasiswa | Detail tugas, form unggah berkas, riwayat pengumpulan & pengingat |
| `/dashboard/profil` | Mahasiswa | Identitas, buat kode tautan / putuskan akun Telegram Bot |
| `/dosen` | Dosen | Terbitkan tugas baru, pantau kumpul, picu pengingat manual |
| `/admin` | Admin (Google) | Ringkasan Sistem BI + filter + drill-down + Chatbot |
| `/admin/cerita` | Admin (Google) | Ringkasan Cerita (Data Storytelling) |
| `/admin/detail` | Admin (Google) | Daftar Penugasan (filter status, cari, paginasi) |
| `/admin/asisten` | Admin (Google) | Asisten BI (chatbot data dashboard) |
| `/admin/evaluasi` | Admin (Google) | Analitik & Model (evaluasi XGBoost) |
| `/admin/kelas` | Admin (Google) | Perbandingan ketepatan waktu per kelas |
| `/api/cron/pengingat` | Cron (`CRON_SECRET`) | Siklus pengingat H-3/H-1 & outbox Telegram |
| `/api/telegram/webhook` | Webhook Telegram | Menerima perintah `/start <kode>` |
| `/api/auth/google` | Publik | Mulai OAuth Google untuk dashboard BI |
| `/api/auth/google/callback` | Publik | Callback OAuth, validasi allowlist, set sesi admin |

</details>

---

## 🔑 Akun Demo

Semua akun mahasiswa & dosen demo menggunakan kata sandi yang sama: **`RemindU-Demo-2026`**

### 👨‍🏫 Dosen

| Peran | Email | Nama / ID | Catatan Demo |
| :--- | :--- | :--- | :--- |
| **Dosen** | `dosen.data@remindu.test` | Dr. Bimo Aryasatya, M.Kom. (`D001`) | Mengampu 4 kelas bidang Data |
| **Dosen** | `dosen.bisnis@remindu.test` | Dr. Sekar Ayu Wulandari, M.M. (`D002`) | Mengampu 4 kelas bidang Bisnis |
| **Dosen** | `dosen.teknologi@remindu.test` | Dr. Yudha Pranata, M.T. (`D003`) | Mengampu 4 kelas bidang Teknologi |

### 🎓 Mahasiswa (contoh)

| Peran | Email | Nama / Kelas | Catatan Demo |
| :--- | :--- | :--- | :--- |
| **Mahasiswa** | `mhs067@remindu.test` | Mochammad Jibril Alfathar (`Data D`) | Punya pengingat H-1 `A004535` |
| **Mahasiswa** | `mhs064@remindu.test` | Danang Lestari (`Data D`) | Data lengkap (lewat tenggat, kritis, gagal → berhasil) |
| **Mahasiswa** | `mhs001@remindu.test` | Aditya Pratama (`Data A`) | Semua tugas terbit sudah selesai |
| **Mahasiswa** | `mhs085@remindu.test` | Akun contoh (`Bisnis A`) | Contoh akun bidang Bisnis |
| **Mahasiswa** | `mhs169@remindu.test` | Akun contoh (`Teknologi A`) | Contoh akun bidang Teknologi |

> Total tersedia **252 akun mahasiswa dummy**: `mhs001@remindu.test` s.d. `mhs252@remindu.test` (21 akun per kelas × 12 kelas: Data, Bisnis, Teknologi A–D).

### 🛡 Admin Dashboard BI

Dashboard BI **tidak memakai kata sandi** — klik **"Sign in with Google (dashboard BI)"** di halaman `/login`.

- Allowlist bawaan: email penguji di kode (`src/app/api/auth/google/callback/route.ts`) + daftar di env `ADMIN_GOOGLE_EMAILS` (pisahkan dengan koma).
- Email Google harus terverifikasi (`email_verified: true`) dan cocok dengan `GOOGLE_CLIENT_ID`.

<details>
<summary><b>🕒 Mode Waktu Simulasi (APP_NOW)</b></summary>
<br>

Jika env `APP_NOW` diisi (format ISO 8601 lengkap dengan offset), seluruh aplikasi memakai waktu tersebut sebagai "sekarang" — termasuk masa berlaku sesi login dan kode tautan Telegram. Contoh nilai demo yang punya tugas aktif:

```env
APP_NOW=2026-10-15T08:00:00+07:00
```

Kosongkan untuk memakai jam sistem. Halaman `/cek-koneksi` menampilkan sumber waktu yang sedang aktif.

</details>

---

## 🎯 Coba Demo 5 Menit

- [ ] **Masuk sebagai dosen** (`dosen.data@remindu.test`) → terbitkan satu tugas baru ke kelas Data → lihat konfirmasi & daftar tugas.
- [ ] Klik **Jalankan Pengingat Sekarang** → lihat ringkasan H-3/H-1 baru dan antrean Telegram.
- [ ] **Masuk sebagai mahasiswa** (`mhs064@remindu.test`) → buka `/dashboard` → cek kartu ringkasan, pengingat, dan tugas prioritas.
- [ ] Buka detail tugas → **kumpulkan berkas** (≤ 2 MB) → pastikan status berubah dan form terkunci.
- [ ] Buka **Profil** → buat kode tautan Telegram → kirim `/start <kode>` ke bot (opsional, perlu token bot).
- [ ] **Masuk sebagai admin** via Google → buka `/admin` → coba filter tanggal, drill-down batang, klik donat, dan tanya **Asisten BI**.
- [ ] Buka `/admin/cerita`, `/admin/detail`, `/admin/evaluasi`, `/admin/kelas` untuk melihat sisi BI.

---

## 🚀 Mulai Cepat (Lokal)

**Prasyarat:** Node.js `24.x`, npm, dan database Neon Postgres (connection string ber-pooler) yang **sudah memiliki schema `remindu` beserta 6 tabel asli Tahap 1** — migrasi `0001–0003` bersifat aditif di atas skema tersebut.

```bash
git clone https://github.com/alfathar77/remindu-app.git
cd remindu-app
npm install

# Salin .env.example menjadi .env.local lalu isi nilainya
cp .env.example .env.local

npm run db:migrasi        # Terapkan migrasi SQL aditif (0001–0003)
npm run db:seed           # Seed data dummy Tahap 2 (idempoten)
npm run db:seed-dosen     # Seed 3 akun dosen demo + pemetaan kelas (idempoten)

npm run dev               # Jalankan di http://localhost:3000
```

Buka `http://localhost:3000` → masuk dengan akun demo di atas, atau cek diagnostik di `/cek-koneksi`.

> **Catatan:** `npm run db:seed` mengisi 48 mata kuliah, 252 mahasiswa, 233 detail tugas, dan 4.830 penugasan reguler (+ 50 penugasan uji). Kedua seed bersifat idempoten dan tidak menimpa tugas buatan dosen (`B####`).

<details>
<summary><b>🧰 Semua Script npm</b></summary>
<br>

| Script | Fungsi |
| :--- | :--- |
| `npm run dev` | Jalankan server pengembangan Next.js |
| `npm run build` | Build produksi |
| `npm run start` | Jalankan build produksi |
| `npm run lint` | ESLint |
| `npm run typecheck` | Pemeriksaan tipe TypeScript (`tsc --noEmit`) |
| `npm run db:migrasi` | Terapkan file `migrations/*.sql` berurutan, catat checksum di `remindu.migrasi` |
| `npm run db:seed` | Seed data dummy Tahap 2 (idempoten) |
| `npm run db:seed-dosen` | Seed 3 dosen demo & pemetaan 12 kelas (idempoten) |
| `npm run db:verifikasi` | Verifikasi hasil seed Tahap 2 |
| `npm run db:verifikasi-tahap6` | Verifikasi data Tahap 6 |

</details>

<details>
<summary><b>🗄 Skema Database (schema <code>remindu</code>)</b></summary>
<br>

| Kelompok | Tabel |
| :--- | :--- |
| **Tahap 1 (asli)** | `kelas`, `tugas`, `penugasan`, `pengingat`, `pengumpulan`, `masukan` |
| **Migrasi 0001 (Tahap 2)** | `mata_kuliah`, `mahasiswa`, `tugas_detail`, `penugasan_mahasiswa` |
| **Migrasi 0002 (Tahap 5)** | `notifikasi`, `notifikasi_kanal`, `telegram_mahasiswa`, `telegram_kode_tautan` |
| **Migrasi 0003 (Tahap 6)** | `dosen`, `dosen_kelas`, `tugas_dosen`, `pengumpulan_berkas` + sequence `nomor_tugas_baru`, `nomor_unggah_baru` |
| **Pendukung** | `migrasi` (catatan nama file + checksum SHA-256) |

Prinsip migrasi: **aditif-only**, satu transaksi per file, file lama tidak boleh diubah (checksum diverifikasi). Detail arsitektur notifikasi ada di [`docs/arsitektur-notifikasi.md`](docs/arsitektur-notifikasi.md).

</details>

---

## 🔐 Variabel Lingkungan

Salin `.env.example` ke `.env.local`. Jangan pernah commit `.env.local`.

| Variabel | Wajib | Keterangan |
| :--- | :---: | :--- |
| `DATABASE_URL` | ✅ | Connection string Neon Postgres (gunakan host berakhiran `-pooler`, `?sslmode=require`) |
| `SESSION_SECRET` | ✅ | Rahasia HMAC-SHA256 cookie sesi; minimal 32 karakter (disarankan hex 64 karakter) |
| `CRON_SECRET` | ✅ (cron) | Bearer token endpoint `/api/cron/pengingat`; huruf/angka saja, tanpa spasi |
| `TELEGRAM_BOT_TOKEN` | ⬜ | Token bot dari @BotFather; jika kosong kanal Telegram ditandai `dilewati` |
| `TELEGRAM_WEBHOOK_SECRET` | ⬜ | Rahasia header `X-Telegram-Bot-Api-Secret-Token` (huruf, angka, `_`, `-`) |
| `TELEGRAM_BOT_USERNAME` | ⬜ | Username bot tanpa `@` untuk tombol deep link di halaman Profil |
| `TELEGRAM_API_BASE_URL` | ⚠️ uji lokal | Hanya untuk server tiruan saat pengujian; **jangan diisi di Vercel** |
| `APP_NOW` | ⬜ | Override waktu "sekarang" (ISO 8601 + offset), mis. `2026-10-15T08:00:00+07:00` |
| `GEMINI_API_KEY` | ⬜ | Kunci Google AI Studio untuk Asisten BI |
| `GEMINI_MODEL` | ⬜ | Model Gemini; default `gemini-3.5-flash-lite` |
| `GOOGLE_CLIENT_ID` | ⬜ | Client ID OAuth Google untuk login admin Dashboard BI |
| `GOOGLE_CLIENT_SECRET` | ⬜ | Client Secret OAuth Google |
| `ADMIN_GOOGLE_EMAILS` | ⬜ | Email admin tambahan (pisahkan koma) |

---

## ☁️ Deploy & Operasional

### Vercel

1. Import repo ke Vercel, lalu isi Environment Variables di atas (minimal `DATABASE_URL`, `SESSION_SECRET`, `CRON_SECRET`).
2. `vercel.json` sudah mengatur region **`sin1`** dan cron harian `/api/cron/pengingat` pada **`0 1 * * *` UTC (08.00 WIB)**.
3. Deploy. Vercel akan mengirim `Authorization: Bearer <CRON_SECRET>` otomatis ke endpoint cron.

Respons sukses cron hanya berisi ringkasan jumlah (tanpa token/`chat_id`):

```json
{
  "ok": true,
  "waktu": "2026-10-15T08:00:00.000Z",
  "perJenis": { "H3": { "baru": 0 }, "H1": { "baru": 1 } },
  "totalNotifikasiBaru": 1,
  "telegram": { "diproses": 1, "terkirim": 1, "gagal": 0, "dilewati": 0 }
}
```

### Telegram Bot (opsional)

1. Buat bot via @BotFather → isi `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, dan `TELEGRAM_BOT_USERNAME`.
2. Daftarkan webhook (header secret harus sama dengan `TELEGRAM_WEBHOOK_SECRET`):

```bash
curl -X POST "https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://<domain-anda>/api/telegram/webhook","secret_token":"<TELEGRAM_WEBHOOK_SECRET>"}'
```

3. Mahasiswa membuka `/dashboard/profil` → **Buat kode tautan** → kirim `/start <kode>` (atau tekan tombol deep link). Kode berlaku 15 menit dan sekali pakai.

### Google OAuth untuk Dashboard BI

1. Buat OAuth Client (Web) di Google Cloud Console.
2. Tambahkan Authorized redirect URI: `https://<domain-anda>/api/auth/google/callback`.
3. Isi `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, dan `ADMIN_GOOGLE_EMAILS`.

---

## 📊 Dashboard BI

Dashboard BI menggabungkan data simulasi dari tabel `kelas`, `tugas`, `penugasan`, `pengumpulan`, dan `pengingat` (hanya penugasan simulasi berawalan `A`/`P`, batas pengamatan **15 Desember 2026**).

### Data Storytelling

Halaman `/admin/cerita` menunjukkan bahwa **ketepatan waktu turun seiring bertambahnya tugas lain** yang dikerjakan bersamaan. Usulan tindakan: uji pengingat lebih awal untuk mahasiswa dengan ≥ 3 tugas lain, lalu bandingkan ketepatannya.

### Model Prediksi XGBoost

Target: **jam dari tugas terbit sampai unggahan berhasil pertama**. Fitur: `tersedia` (tenggat − waktu terbit), `estimasi_jam`, `tugas_lain`, dan one-hot `jenis`.

| Metrik (data uji Sep–Nov 2026) | XGBoost | Baseline median |
| :--- | ---: | ---: |
| MAE (jam) | **8,51** | 25,30 |
| RMSE (jam) | **11,46** | 32,18 |
| MAPE | **14,14%** | 44,17% |
| R² | **0,87** | ≈ 0,00 |

Jumlah data: latih **3.880**, uji **589**, demo **50**. Hasil tersimpan di `src/data/prediksi.json` dan ditampilkan di `/admin/evaluasi` (scatter aktual vs prediksi, galat terbesar, data demo tanpa aktual).

Untuk melatih ulang model:

```bash
# butuh Python + pandas, numpy, xgboost, openpyxl
python scripts/model/latih.py dataset.xlsx
```

### Asisten BI (Gemini)

- Semua angka dihitung di server (`ringkasData`) dan dikirim sebagai konteks; Gemini tidak menghitung sendiri.
- Aturan ketat: hanya menjawab pertanyaan yang relevan dengan data dashboard; di luar itu dijawab penolakan standar (`relevan: false`).
- Batasan: riwayat maks. 9 pesan terakhir, tiap pesan ≤ 2.000 karakter, `temperature: 0`, timeout 30 detik.
- Di `/admin`, perintah teks seperti *"diagram donat terlambat"* ditangani langsung tanpa memanggil Gemini.

---

## 🔔 Cara Kerja Pengingat

| Jenis | Kondisi sisa waktu | Keterangan |
| :--- | :--- | :--- |
| `H3` | `24 jam < sisa ≤ 72 jam` | Mendesak (≤ 3 hari, di luar kritis) |
| `H1` | `0 < sisa ≤ 24 jam` | Kritis (≤ 24 jam) |

Kandidat pengingat: penugasan reguler milik mahasiswa, tugas sudah terbit (`waktu_terbit ≤ now`), `tenggat > now`, belum ada `pengumpulan` berstatus `Berhasil` dengan `waktu_unggah ≤ now`, dan belum ada notifikasi untuk `(id_penugasan, jenis)`.

```mermaid
sequenceDiagram
    autonumber
    participant P as Cron Vercel / Tombol Dosen
    participant O as Orkestrator Pengingat
    participant DB as Neon Postgres
    participant TG as Telegram Bot API

    P->>O: jalankanSiklusPengingat(now)
    O->>DB: Pilih kandidat H3 & H1 (as-of now)
    O->>DB: INSERT notifikasi ... ON CONFLICT DO NOTHING
    O->>DB: Outbox dalam_aplikasi → terkirim
    O->>DB: Outbox telegram → menunggu (bila tautan aktif)
    O->>DB: Klaim atomik baris outbox (lease)
    O->>TG: sendMessage (parse_mode HTML)
    TG-->>O: respons API
    O->>DB: terkirim / gagal (retry maks 3×) / dilewati
```

- Status kanal: `menunggu`, `mengirim`, `terkirim`, `gagal`, `dilewati`.
- Galat sementara (jaringan/5xx/429) diulang hingga 3 percobaan; galat permanen (mis. 400/403) tidak diulang.
- `TELEGRAM_BOT_TOKEN` kosong → kanal Telegram `dilewati` tanpa panggilan jaringan; pengingat dalam aplikasi tetap berjalan.
- Detail teknis lengkap: [`docs/arsitektur-notifikasi.md`](docs/arsitektur-notifikasi.md).

---

## 🗂 Struktur Proyek

```text
remindu-app/
├─ src/
│  ├─ app/
│  │  ├─ (app)/dashboard/          # Ruang mahasiswa (beranda, tugas, detail, profil)
│  │  ├─ dosen/                    # Ruang dosen (terbitkan tugas, picu pengingat)
│  │  ├─ admin/                    # Dashboard BI (ringkasan, cerita, detail, asisten, evaluasi, kelas)
│  │  ├─ api/                      # Cron pengingat, webhook Telegram, OAuth Google
│  │  ├─ login/                    # Halaman & server action login
│  │  ├─ cek-koneksi/              # Diagnostik database & waktu
│  │  └─ page.tsx                  # Landing page publik
│  ├─ components/                  # Komponen UI (badge, kartu, header, navigasi)
│  ├─ data/prediksi.json           # Hasil evaluasi model XGBoost
│  ├─ db/                          # Koneksi & skema Drizzle
│  └─ lib/                         # Auth, notifikasi, BI, Gemini, validasi, waktu
├─ migrations/                     # SQL aditif 0001–0003
├─ scripts/                        # Migrasi, seed, verifikasi, model/latih.py
├─ docs/arsitektur-notifikasi.md   # Dokumen arsitektur notifikasi
├─ public/Bakrie University.png    # Logo
├─ vercel.json                     # Region sin1 + cron harian
└─ next.config.ts                  # Header keamanan + batas body server action
```

---

## 🛡 Keamanan & Privasi

- **Sesi** — token stateless `{ sub, peran, iat, exp }` ditandatangani HMAC-SHA256; cookie `remindu_sesi` bersifat `HttpOnly`, `SameSite=Lax`, `Secure` di produksi, berlaku 8 jam. Data pengguna selalu diambil ulang dari database.
- **Login** — verifikasi bcrypt + hash tiruan untuk menyamakan waktu respons saat email tidak ditemukan (anti-enumerasi akun).
- **Otorisasi** — peran `mahasiswa`, `dosen`, `admin`; setiap halaman & server action memeriksa ulang sesi di server (`wajibMahasiswa`, `wajibDosen`, `wajibAdmin`).
- **Endpoint publik** — cron dan webhook membandingkan rahasia secara timing-safe; tanpa rahasia yang sesuai → 401/503. Respons tidak pernah memuat token, `chat_id`, atau detail error mentah.
- **Berkas** — validasi ekstensi & ukuran di klien dan server, maks. 2 MB, disimpan base64 di DB; isi berkas tidak pernah dikirim ke UI (hanya metadata).
- **Header keamanan** — `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; `poweredByHeader: false`.
- **Data & privasi** — semua data fiktif; dashboard admin menampilkan agregat tanpa identitas mahasiswa.

---

## 📌 Catatan & Batasan

- Ini adalah **MVP data simulasi** untuk tugas kuliah; bukan portal resmi Universitas Bakrie.
- Semua tampilan waktu memakai zona `Asia/Jakarta` (WIB) melalui satu sumber waktu (`getNow()`); `APP_NOW` dapat menggeser waktu untuk demo.
- Belum ada registrasi mandiri — akun dibuat lewat seed.
- Unggahan disimpan sebagai base64 di database (bukan object storage), dibatasi 2 MB.
- Vercel Hobby menjalankan cron sekali sehari; gunakan tombol **Jalankan Pengingat Sekarang** di `/dosen` untuk memicu siklus secara manual.
- Dashboard BI hanya mengolah dataset simulasi (`A`/`P`) dan belum memasukkan tugas baru (`B####`) yang diterbitkan lewat ruang dosen.
- Model XGBoost dievaluasi dari file statis `src/data/prediksi.json`; pelatihan ulang dilakukan manual dengan script Python.
- Asisten BI membutuhkan `GEMINI_API_KEY`; tanpa kunci, chatbot akan menampilkan pesan bahwa kunci belum diatur.
- Login Google admin dibatasi allowlist email.

---

<div align="center">

**RemindU MVP** — dibuat untuk tugas kuliah, dengan data simulasi.

<a href="https://remindu-app-beta.vercel.app"><strong>🌐 Buka Live Demo</strong></a> • <a href="#remindu--mvp"><strong>⬆ Kembali ke Atas</strong></a>

</div>
