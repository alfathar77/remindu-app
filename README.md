<div align="center">

<img src="public/Bakrie%20University.png" alt="Logo Universitas Bakrie" width="84" />

# RemindU — MVP

**Aplikasi web e-learning mahasiswa dengan pengingat tugas otomatis (H-3 & H-1) via Web & Telegram Bot.**

<p>
  <a href="https://remindu-app-beta.vercel.app"><strong>🌐 Live Demo</strong></a> •
  <a href="#-akun-demo"><strong>🔑 Akun Demo</strong></a> •
  <a href="#-mulai-cepat-lokal"><strong>🚀 Mulai Cepat</strong></a> •
  <a href="#-deploy--operasional"><strong>☁️ Deploy</strong></a>
</p>

![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-Postgres-00E599?style=flat-square&logo=postgresql&logoColor=black)
![Telegram](https://img.shields.io/badge/Telegram-Bot_API-26A5E4?style=flat-square&logo=telegram&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel)

</div>

---

> **Catatan:** RemindU adalah **MVP proyek tugas kuliah** menggunakan **data simulasi** (zona waktu `Asia/Jakarta` / WIB). Bukan portal resmi Universitas Bakrie.

## ✨ Fitur Utama

- **Landing Page Publik (`/`)** — Penjelasan singkat alur RemindU dengan tombol masuk langsung.
- **Autentikasi & Peran Otomatis (`/login`)** — Cookie sesi HMAC-SHA256 (`HttpOnly`, `SameSite=Lax`, berlaku 8 jam). Sistem otomatis mengarahkan **Mahasiswa → `/dashboard`** dan **Dosen → `/dosen`**.
- **Ruang Mahasiswa (`/dashboard`)** — 4 kartu ringkasan status, filter mata kuliah & pencarian (`/dashboard/tugas`), unggah berkas hingga **2 MB** (terkunci setelah *Berhasil*, terlambat tetap tercatat), serta seksi pengingat aktif.
- **Ruang Dosen (`/dosen`)** — Terbitkan tugas baru ke seluruh 21 mahasiswa di kelas ampu secara atomik, pantau jumlah pengumpulan *real-time*, dan tombol **Jalankan Pengingat Sekarang** untuk keperluan demo.
- **Pengingat Otomatis H-3 / H-1 & Telegram Bot** — Cron harian via Vercel (`0 1 * * *` UTC / 08.00 WIB) yang idempoten & anti-duplikat. Mahasiswa dapat menautkan akun Telegram melalui kode sekali pakai di `/dashboard/profil`.

---

## 🔑 Akun Demo

Semua akun demo menggunakan kata sandi yang sama: **`RemindU-Demo-2026`**

| Peran | Email | Nama / Kelas | Catatan Demo |
| :--- | :--- | :--- | :--- |
| **Dosen** | `dosen.data@remindu.test` | Dr. Bimo Aryasatya (`D001`) | Mengampu Data (`K01–K04`) |
| **Dosen** | `dosen.bisnis@remindu.test` | Dr. Sekar Ayu Wulandari (`D002`) | Mengampu Bisnis (`K05–K08`) |
| **Dosen** | `dosen.teknologi@remindu.test` | Dr. Yudha Pranata (`D003`) | Mengampu Teknologi (`K09–K12`) |
| **Mahasiswa** | `mhs067@remindu.test` | Mochammad Jibril Alfathar (`K04`) | Punya pengingat H-1 `A004535` |
| **Mahasiswa** | `mhs064@remindu.test` | Danang Lestari (`K04`) | Data lengkap (lewat tenggat, kritis, gagal → berhasil) |
| **Mahasiswa** | `mhs001@remindu.test` | Aditya Pratama (`K01`) | Semua tugas terbit sudah selesai |

<details>
<summary><b>📍 Daftar Lengkap Rute Aplikasi</b></summary>
<br>

| Rute | Akses | Fungsi |
| :--- | :--- | :--- |
| `/` | Publik | Landing page statis MVP |
| `/login` | Publik | Form masuk (deteksi peran otomatis) |
| `/cek-koneksi` | Publik | Diagnostik koneksi database & waktu aplikasi |
| `/dashboard` | Mahasiswa | Ringkasan tugas, progres, pengingat terbaru |
| `/dashboard/tugas` | Mahasiswa | Daftar seluruh tugas + filter status/MK/pencarian |
| `/dashboard/tugas/[id]` | Mahasiswa | Detail tugas, form unggah berkas, riwayat pengingat |
| `/dashboard/profil` | Mahasiswa | Buat kode tautan / putuskan akun Telegram Bot |
| `/dosen` | Dosen | Terbitkan tugas baru, pantau kumpul, picu pengingat manual |
| `/api/cron/pengingat` | Cron (`CRON_SECRET`) | Siklus pengingat H-3/H-1 & outbox Telegram |
| `/api/telegram/webhook` | Webhook Telegram | Menerima perintah `/start <kode>` |

</details>

---

## 🚀 Mulai Cepat (Lokal)

```bash
git clone [https://github.com/alfathar77/remindu-app.git](https://github.com/alfathar77/remindu-app.git)
cd remindu-app
npm install

# Salin .env.example menjadi .env.local lalu isi nilainya
npm run db:seed-dosen   # Seed 3 akun dosen demo (idempoten)
npm run dev
