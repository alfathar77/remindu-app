# RemindU — MVP

Aplikasi web e-learning mahasiswa (MVP proyek tugas kuliah, **data simulasi**) dengan
pengingat tugas. Bukan portal resmi Universitas Bakrie.

- Stack: Next.js 16 (App Router, TypeScript), Tailwind CSS v4, Neon Postgres + Drizzle ORM
- Bahasa antarmuka: Indonesia · Zona waktu: Asia/Jakarta (WIB)
- Database: schema `remindu`, tabel asli `kelas`, `tugas`, `penugasan`, `pengingat`,
  `pengumpulan`, `masukan` (sudah terisi; **tidak** dibuat ulang oleh aplikasi)

> Status: **Tahap 8 selesai** — tombol **Jalankan Pengingat Sekarang** di ruang dosen
> (`/dosen`) untuk memicu siklus pengingat H-3/H-1 + Telegram secara manual lewat Server
> Action khusus sesi dosen, lengkap dengan ringkasan hasilnya, sehingga demo tidak perlu
> menunggu cron Vercel Hobby yang hanya berjalan sekali sehari. Tahap 1–7 (autentikasi,
> data dummy, dashboard/daftar/detail tugas, pengingat otomatis H-3/H-1 + Telegram,
> landing page, ruang dosen, unggah tugas, kesiapan & panduan deploy Vercel) tetap
> berjalan seperti sebelumnya. Revisi tampilan terakhir: logo huruf "R" diganti **Logo
> Universitas Bakrie** (`public/Bakrie University.png`) di semua header/brand dan
> favicon tab browser, serta seluruh label tahap sebelumnya diganti **"MVP"**.

## Menjalankan secara lokal

```bash
cd remindu-app
npm install
# Salin .env.example → .env.local lalu isi DATABASE_URL, SESSION_SECRET, CRON_SECRET,
# TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET (TELEGRAM_BOT_USERNAME opsional).
npm run db:seed-dosen   # 3 akun dosen demo + pemetaan kelas ampu (idempoten)
npm run dev
```

Buka http://localhost:3000 — `/` menampilkan landing page statis dengan tombol **Masuk**
ke `/login`. Halaman diagnostik tetap tersedia di `/cek-koneksi`.

### Environment variables

| Variabel | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | Connection string Neon Postgres (pakai connection string ber-pooler). Hanya di `.env.local` / Environment Variables Vercel. |
| `APP_NOW` | tidak | Override waktu "sekarang" (ISO 8601 dengan offset), mis. `2026-10-15T08:00:00+07:00`. Kosong = jam sistem. Lihat catatan mode demo vs jam nyata di bagian Tahap 7. |
| `SESSION_SECRET` | ya (login) | Rahasia penandatangan cookie sesi, string acak minimal 32 karakter (disarankan hex 64). Contoh membuat: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Hanya di `.env.local` / Environment Variables Vercel. |
| `CRON_SECRET` | ya (cron) | Rahasia endpoint `/api/cron/pengingat`. Vercel Cron mengirim `Authorization: Bearer <CRON_SECRET>` otomatis. Gunakan huruf/angka saja (mis. hex 64), tanpa spasi/baris baru. Bila kosong endpoint membalas 503. |
| `TELEGRAM_BOT_TOKEN` | ya (kirim Telegram) | Token bot dari @BotFather. Bila kosong, kanal Telegram ditandai `dilewati` tanpa panggilan jaringan (pengingat dalam aplikasi tetap berjalan). Jangan pernah di-commit/ditampilkan. |
| `TELEGRAM_WEBHOOK_SECRET` | ya (webhook) | Rahasia yang harus sama dengan header `X-Telegram-Bot-Api-Secret-Token` saat mendaftarkan `setWebhook`. Hanya huruf, angka, `_`, dan `-` (1–256 karakter; mis. hex 64). Bila kosong webhook membalas 503. |
| `TELEGRAM_BOT_USERNAME` | tidak | Username bot tanpa `@` untuk tombol deep link `https://t.me/<bot>?start=<kode>` di halaman Profil. |
| `TELEGRAM_API_BASE_URL` | tidak (khusus uji) | Default `https://api.telegram.org`. Hanya untuk mengarahkan pengujian ke server tiruan lokal; **jangan diisi di Vercel/produksi**. |

`.env.local` (di-ignore oleh git) berisi nilai lokal untuk semua variabel di atas.
Jangan pernah meng-commit, membagikan, atau menampilkan isinya di chat/log/UI.
Daftar lengkap nilai yang wajib diisi di dashboard Vercel ada di bagian
[Tahap 7](#tahap-7--persiapan--panduan-deploy-ke-vercel-hobby).

## Aturan waktu

Semua fitur membaca "sekarang" lewat satu fungsi, `getNow()` di `src/lib/waktu.ts`
(server-only). Bila `APP_NOW` diisi, nilai itu yang dipakai; bila kosong, jam sistem.
Tampilan waktu selalu diformat ke `Asia/Jakarta`.

## Autentikasi & peran pengguna (Tahap 3 & 6)

| Rute | Akses | Keterangan |
|---|---|---|
| `/login` | publik | Form email + kata sandi. Email dicari di `remindu.mahasiswa` lalu `remindu.dosen`; sukses → `/dashboard` (mahasiswa) atau `/dosen` (dosen). Sesi valid diarahkan sesuai peran. Menampilkan info akun demo mahasiswa (3 contoh) + 3 akun dosen dan tautan kembali ke `/`. |
| `/dashboard` | wajib login mahasiswa | Beranda tugas: sapaan & waktu acuan, 4 kartu ringkasan (total terbit; belum dikumpulkan + rincian kritis/tenggat ≤3 hari; lewat tenggat; sudah dikumpulkan + tepat/terlambat), bar progres, seksi **Pengingat** (maks. 5 pengingat dalam aplikasi terbaru as-of `now`), "Perlu ditindaklanjuti" (maks 5), "Pengumpulan terbaru" (maks 3). |
| `/dashboard/tugas` | wajib login mahasiswa | Daftar seluruh tugas terbit milik mahasiswa login. Chip filter status (`?status=semua\|belum\|mendesak\|lewat\|selesai`), filter mata kuliah (`?mk=MKxxx`), pencarian (`?q=`: judul, jenis, kode/nama MK; tanpa membedakan huruf besar-kecil). |
| `/dashboard/tugas/[idPenugasan]` | wajib login mahasiswa | Detail tugas milik mahasiswa login yang sudah terbit: status pengumpulan, rincian tugas, **form unggah berkas** (bila belum ada `Berhasil` as-of `now`), riwayat percobaan pengumpulan + metadata berkas as-of `now`, dan riwayat pengingat H-3/H-1 beserta status kanal dalam aplikasi & Telegram (tanpa `chat_id`). Bukan milik akun / belum terbit / data uji / ID tidak valid → halaman 404 "Tugas tidak ditemukan". |
| `/dashboard/profil` | wajib login mahasiswa | Identitas mahasiswa dan pengelolaan tautan Telegram: status tautan, **Buat kode tautan** sekali pakai (berlaku 15 menit), tombol deep link (bila `TELEGRAM_BOT_USERNAME` diisi), dan **Putuskan tautan**. `chat_id` tidak pernah ditampilkan. |
| `/dosen` | wajib login dosen | Ruang dosen: kartu **Pengingat otomatis H-3/H-1** dengan tombol **Jalankan Pengingat Sekarang** (Tahap 8; memicu satu siklus pengingat manual dan menampilkan ringkasan H-3/H-1 baru + Telegram terkirim/dilewati), form **Terbitkan tugas baru** (kelas ampu → MK kelas → jenis → judul → tenggat WIB → estimasi), dan daftar tugas yang diterbitkan beserta jumlah mahasiswa & jumlah sudah mengumpulkan as-of `now`. Sesi mahasiswa dialihkan ke `/dashboard`. |
| `/` | publik | Landing page statis (selalu tampil walau ada cookie sesi) dengan tombol **Masuk** → `/login`. |
| `/cek-koneksi` | publik | Diagnostik database dan waktu. |

Cara kerja singkat:

- Login memverifikasi email + sandi terhadap hash bcrypt lewat Server Action: cari di
  `remindu.mahasiswa`, bila tidak ada cari di `remindu.dosen`. Email tidak ditemukan dan
  sandi salah memberi pesan generik yang sama (“Email atau kata sandi salah.”). Sukses →
  `/dashboard` (mahasiswa) atau `/dosen` (dosen).
- Sesi bersifat stateless: token berisi `{ sub, peran, iat, exp }` yang ditandatangani
  HMAC-SHA256 dengan `SESSION_SECRET`, berlaku 8 jam. `peran` = `"mahasiswa"` (`sub` =
  `id_mahasiswa`) atau `"dosen"` (`sub` = `id_dosen`); token lama tanpa `peran` tetap
  valid dan diperlakukan sebagai mahasiswa, nilai `peran` lain ditolak. Cookie
  `remindu_sesi` bersifat `HttpOnly`, `SameSite=Lax`, `Secure` di produksi, `Path=/`.
- Masa berlaku dicek memakai `getNow()` (mengikuti `APP_NOW`). Bila `APP_NOW` diubah,
  token lama bisa dianggap kedaluwarsa sehingga perlu login ulang.
- Validasi sebenarnya ada di server (`src/lib/auth.ts`): `getMahasiswaSaatIni` (menolak
  token dosen), `getDosenSaatIni`, `wajibMahasiswa()` (dosen dialihkan ke `/dosen`), dan
  `wajibDosen()` (mahasiswa dialihkan ke `/dashboard`). `src/proxy.ts` hanya memeriksa
  keberadaan cookie untuk `/dashboard*` dan `/dosen*`.
- Halaman dinamis membaca cookie/DB di dalam `<Suspense>` (kompatibel Cache
  Components). Logout menghapus cookie lalu kembali ke `/login`.

File utama: `src/lib/konstanta-sesi.ts`, `src/lib/sesi.ts`, `src/lib/auth.ts`,
`src/app/login/{page.tsx,form-login.tsx,actions.ts,status.ts}`, `src/app/page.tsx`,
`src/app/(app)/layout.tsx`, `src/app/dosen/layout.tsx`,
`src/components/HeaderPengguna.tsx`, `src/components/HeaderDosen.tsx`,
`src/components/TombolKeluar.tsx`, `src/proxy.ts`.

## Dashboard tugas mahasiswa (Tahap 4)

Semua data dibaca read-only dari tabel yang sudah ada (tanpa migrasi/tabel baru) dan
dihitung relatif terhadap `getNow()`:

- Hanya penugasan milik mahasiswa yang login (`remindu.penugasan_mahasiswa`) dan tugas
  yang sudah terbit (`waktu_terbit <= now`) yang ditampilkan. Data uji `T-01..T-03` /
  `P-01..P-50` tidak dipetakan ke mahasiswa sehingga tidak pernah muncul di UI.
- Baris pengumpulan dengan `waktu_unggah > now` diabaikan (belum dianggap ada).

### Aturan status (as-of `now`)

| Status | Kondisi |
|---|---|
| Sudah dikumpulkan — **Tepat waktu** | Ada baris `Berhasil` dengan `waktu_unggah <= now`, dan waktu `Berhasil` paling awal `<= tenggat`. |
| Sudah dikumpulkan — **Terlambat dikumpulkan** | Ada baris `Berhasil` dengan `waktu_unggah <= now`, dan waktu `Berhasil` paling awal `> tenggat`. |
| **Lewat tenggat** | Belum ada `Berhasil` as-of `now` dan `tenggat <= now`. |
| **Belum dikumpulkan — Kritis ≤24 jam** | Belum ada `Berhasil` as-of `now`, `tenggat > now`, sisa waktu `<= 24 jam`. |
| **Belum dikumpulkan — Mendesak ≤3 hari** | Belum ada `Berhasil` as-of `now`, sisa waktu `<= 3 hari` (di luar kriteria kritis). |
| **Belum dikumpulkan — biasa** | Belum ada `Berhasil` as-of `now`, sisa waktu `> 3 hari`. |

Baris `Gagal` tidak menandai tugas selesai, tetapi tetap tampil di riwayat percobaan
(halaman detail). Waktu kumpul diambil dari unggahan `Berhasil` paling awal, bukan yang
terakhir.

### Daftar tugas

- Urutan bawaan: belum dikumpulkan lebih dulu (lewat tenggat dulu, lalu tenggat
  terdekat), kemudian yang sudah dikumpulkan (tenggat terbaru lebih dulu).
- Chip status selalu menampilkan jumlah dalam konteks filter mata kuliah + pencarian yang
  sedang aktif: Semua, Belum dikumpulkan (`belum`), Mendesak ≤3 hari (`mendesak`, termasuk
  kritis), Lewat tenggat (`lewat`), Sudah dikumpulkan (`selesai`).
- Parameter tidak dikenal/kosong kembali ke default (semua); nilai ganda memakai nilai
  pertama; `q` dirapikan dan dipotong maksimal 100 karakter; `mk` hanya berlaku untuk mata
  kuliah milik mahasiswa tersebut. Tombol **Reset** mengembalikan ke `/dashboard/tugas`.
- Daftar tidak dipaginasi (maksimal 31 tugas per mahasiswa pada data simulasi).

### Detail tugas & 404

- Detail hanya bisa dibuka untuk penugasan milik mahasiswa login yang tugasnya sudah
  terbit as-of `now`; selain itu memanggil `notFound()` dan menampilkan halaman "Tugas
  tidak ditemukan" di dalam layout mahasiswa (header/footer tetap ada).
- Karena `notFound()` dipanggil di dalam `<Suspense>` pada Next.js 16 (Cache Components),
  respons HTTP-nya **200 dengan `<meta name="robots" content="noindex">`** (soft 404) dan
  konten 404 dirender setelah streaming; alamat yang tidak dikenal tetap 404 biasa.
- Bagian "Pengingat & integrasi Telegram" pada halaman detail kini menampilkan riwayat
  pengingat H-3/H-1 beserta status kanal dalam aplikasi dan Telegram (lihat bagian
  Tahap 5 di bawah).

File utama Tahap 4: `src/lib/status-tugas.ts` (logika murni status/filter/urutan),
`src/lib/tugas.ts` (query read-only), `src/components/NavPengguna.tsx`,
`src/components/StatusTugasBadge.tsx`, `src/components/KartuTugas.tsx`,
`src/components/KartuKesalahanData.tsx`, `src/app/(app)/dashboard/page.tsx`,
`src/app/(app)/dashboard/tugas/page.tsx`,
`src/app/(app)/dashboard/tugas/[idPenugasan]/page.tsx`, `src/app/not-found.tsx`,
`src/app/(app)/not-found.tsx`.

## Skema database

- `src/db/schema.ts`: definisi Drizzle untuk 6 tabel asli di schema `remindu` (hanya untuk
  query dan tipe).
- `src/db/index.ts`: koneksi `@neondatabase/serverless` (driver HTTP) + Drizzle, server-only.
- **Tidak ada** `drizzle-kit push`/`generate` terhadap database. Perubahan struktur hanya
  lewat file migrasi SQL baru yang aditif di `migrations/` dan ditunjukkan dulu sebelum
  dijalankan.

### Data dummy Tahap 2 (sudah diterapkan)

Migrasi `migrations/0001_tahap2_data_tambahan.sql` (aditif, satu transaksi) menambah:

| Tabel | Isi |
|---|---|
| `remindu.mata_kuliah` | 48 mata kuliah dummy (4 per kelas, sesuai bidang) |
| `remindu.mahasiswa` | 252 akun dummy (21 per kelas), email `mhsNNN@remindu.test`, sandi tersimpan sebagai hash bcrypt |
| `remindu.tugas_detail` | 233 baris: judul + mata kuliah untuk setiap tugas (termasuk T-01..T-03) |
| `remindu.penugasan_mahasiswa` | 4.830 relasi penugasan reguler → mahasiswa; `P-xx` tidak dipetakan |

Aturan penting: `UNIQUE (id_mahasiswa, id_tugas)` di `penugasan_mahasiswa` menjamin satu
mahasiswa tidak mendapat tugas yang sama dua kali; FK komposit ke `penugasan` menjaga
`id_tugas` selalu cocok. Data dummy diisi oleh `npm run db:seed` (idempoten, aman diulang)
dan bisa dicek ulang kapan saja dengan `npm run db:verifikasi` (read-only).

**Akun demo** (semua memakai sandi yang sama):

- Email: `mhs001@remindu.test` s.d. `mhs252@remindu.test` (21 akun per kelas, urut kelas)
- Sandi: `RemindU-Demo-2026`
- Akun contoh untuk Tahap 4 (as-of `APP_NOW=2026-10-15T08:00:00+07:00`):
  - `mhs064@remindu.test` (Danang Lestari, Data D) — 20 tugas: 18 selesai (15 tepat,
    3 terlambat), 2 belum dikumpulkan: `A000523` "Latihan Eksplorasi Data" **lewat
    tenggat** dan `A004532` "Latihan Tren Penjualan" **kritis ≤24 jam** (sisa 1 hari).
    Cocok untuk mencoba chip `lewat`/`mendesak`/`belum`, pencarian, dan riwayat
    Gagal → Berhasil (`A000843`).
  - `mhs067@remindu.test` — 20 tugas: 19 selesai, 1 belum **kritis ≤24 jam**
    (`A004535` "Latihan Tren Penjualan").
  - `mhs169@remindu.test` (Joko Pratama, Teknologi A) — 18 tugas: 17 selesai (15 tepat,
    2 terlambat), 1 belum biasa (`A004552` "Laporan Jaringan Komputer", sisa 5 hari 4 jam).
  - `mhs001@remindu.test` (Aditya Pratama, Data A) — 14 tugas terbit, semuanya selesai
    (13 tepat, 1 terlambat); `A004732`/`T0226` belum terbit sehingga tidak tampil.
  - `mhs085@remindu.test` (Bisnis A) — 14 tugas, semuanya tepat waktu (100%).

### Uji cepat Tahap 4

1. Jalankan `npm run dev`, buka `/login`, lalu masuk dengan salah satu akun di atas.
2. Di `/dashboard`: cek 4 kartu ringkasan, bar progres, "Perlu ditindaklanjuti" (maks 5),
   dan "Pengumpulan terbaru" (maks 3).
3. Buka tab **Daftar Tugas** (`/dashboard/tugas`): coba chip status, pilih mata kuliah,
   cari kata (mis. `penjualan`, `DATA104`, `statistika`), lalu **Reset**. URL ikut berubah
   (`?status=...&mk=...&q=...`).
4. Klik salah satu judul tugas untuk membuka detail. Untuk melihat halaman 404, buka
   detail milik akun lain (mis. `/dashboard/tugas/A004552` sebagai `mhs064`) atau
   `/dashboard/tugas/P-01`.
5. Uji waktu aplikasi: hentikan dev server, lalu di PowerShell jalankan
   `$env:APP_NOW='2026-10-14T08:00:00+07:00'; npm run dev`. Tugas yang tadinya kritis
   (`A004532` / `A004535`) berubah menjadi **Mendesak ≤3 hari** dengan "Sisa 2 hari";
   unggahan bertanggal 15 Okt 16.26 / 16 Okt 11.10 masih di masa depan sehingga belum
   dihitung. Setelah selesai, hapus variabel (`Remove-Item Env:APP_NOW`) dan jalankan
   ulang server untuk kembali ke `.env.local`.

Migrasi yang sudah diterapkan tercatat di `remindu.migrasi` (nama file + checksum SHA-256);
jangan mengubah file migrasi lama — buat file baru untuk perubahan berikutnya.

## Pengingat otomatis H-3/H-1 & integrasi Telegram (Tahap 5)

Fitur pengingat otomatis sudah berjalan di atas migrasi aditif
`migrations/0002_tahap5_notifikasi.sql` (4 tabel baru: `notifikasi`,
`notifikasi_kanal`, `telegram_mahasiswa`, `telegram_kode_tautan`). Tabel asli,
tabel Tahap 2, dan `remindu.pengingat` (riwayat simulasi lama) tidak diubah.

### Aturan jendela pengingat (as-of `getNow()`)

| Jenis | Kondisi sisa waktu `tenggat - now` | Label UI |
|---|---|---|
| `H3` | `24 jam < sisa <= 72 jam` | H-3 |
| `H1` | `0 < sisa <= 24 jam` | H-1 |

Jendela saling eksklusif sehingga satu penugasan tidak pernah mendapat H-3 dan H-1
sekaligus. Hanya penugasan reguler (`penugasan_mahasiswa`) dengan tugas terbit
(`waktu_terbit <= now`), belum lewat tenggat (`tenggat > now`), belum ada pengumpulan
`Berhasil` dengan `waktu_unggah <= now`, dan belum punya baris `notifikasi` untuk jenis
tersebut yang menjadi kandidat. Data uji `T-01..T-03` / `P-xx` tidak pernah masuk.

### Alur satu siklus cron

1. `GET`/`POST /api/cron/pengingat` dengan header `Authorization: Bearer <CRON_SECRET>`
   (dibandingkan timing-safe). Secret kosong → 503, salah → 401, error internal → 500
   dengan pesan generik. Respons sukses hanya berisi ringkasan jumlah.
2. Untuk tiap jenis (`H3`, `H1`), satu pernyataan SQL set-based membuat baris
   `notifikasi` (`id N-<idPenugasan>-<jenis>`, `ON CONFLICT (id_penugasan, jenis) DO
   NOTHING`) beserta outbox `notifikasi_kanal`:
   - `dalam_aplikasi` langsung `terkirim` (`NK-<idPenugasan>-<jenis>-dalam_aplikasi`);
   - `telegram` berstatus `menunggu` (`...-telegram`) bila mahasiswa punya tautan aktif.
3. Outbox Telegram diproses dengan klaim atomik `UPDATE ... SET status='mengirim',
   percobaan=percobaan+1 ... RETURNING` sehingga dua cron bersamaan tidak mengirim
   pesan yang sama dua kali. Galat sementara diulang maksimal 3 percobaan; galat
   permanen (mis. 400/403) langsung final `gagal` tanpa diulang. Bila
   `TELEGRAM_BOT_TOKEN` kosong, kanal Telegram ditandai `dilewati` tanpa panggilan
   jaringan. Pengingat dalam aplikasi tetap tercatat apa pun hasil kanal Telegram.
4. Idempoten: pemanggilan ulang tidak membuat notifikasi atau pengiriman baru.

`vercel.json` menjadwalkan cron `0 1 * * *` (UTC 01.00 = 08.00–08.59 WIB) ke
`/api/cron/pengingat` di produksi. Lihat bagian Tahap 7 untuk deploy dan verifikasi
cron. `TELEGRAM_API_BASE_URL` hanya untuk mengarahkan pengujian ke server tiruan lokal
(default `https://api.telegram.org`) dan **tidak boleh** diisi di Vercel.

### Tautan akun Telegram

- `/dashboard/profil`: tombol **Buat kode tautan** membuat kode 10 karakter acak
  (alfabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, tanpa `0/1/I/O`) yang berlaku 15 menit
  dan sekali pakai. Kode disimpan di `telegram_kode_tautan` (`dibuat_pada`,
  `kedaluwarsa_pada`, `dipakai_pada`). Bila `TELEGRAM_BOT_USERNAME` diisi, tampil tombol
  deep link `https://t.me/<bot>?start=<kode>`; instruksi `/start <kode>` selalu tampil.
- Webhook `POST /api/telegram/webhook` memverifikasi header
  `X-Telegram-Bot-Api-Secret-Token` terhadap `TELEGRAM_WEBHOOK_SECRET` (secret kosong →
  503, salah → 401, JSON rusak → 400). Hanya pesan chat privat berupa `/start <kode>`
  yang diproses: klaim kode atomik (`dipakai_pada IS NULL`, belum kedaluwarsa),
  tautkan `chat_id` (satu chat hanya untuk satu mahasiswa; menautkan ulang chat yang
  sama memindahkan tautan), lalu balas pesan statis. Bot tidak pernah menerima sandi
  RemindU. Update lain dibalas 200 tanpa aksi.
- **Putuskan tautan** menghapus baris `telegram_mahasiswa` milik akun. `chat_id` tidak
  pernah ditampilkan di UI, log, maupun respons API.
- Halaman `/dashboard` menampilkan seksi **Pengingat** (maks. 5 notifikasi dalam
  aplikasi terbaru dengan `dibuat_pada <= now`). Detail tugas menampilkan riwayat
  pengingat H-3/H-1 beserta status kanal dalam aplikasi dan Telegram (`Terkirim`,
  `Menunggu dikirim`, `Gagal` + jumlah percobaan, `Dilewati`, atau `Tidak diantrikan`).

Detail rancangan dan implementasi: [`docs/arsitektur-notifikasi.md`](docs/arsitektur-notifikasi.md).

### Uji cepat Tahap 5

Persiapan: `npm run dev` (pastikan `.env.local` berisi `CRON_SECRET`,
`TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`; untuk uji tanpa mengirim ke bot asli,
kosongkan `TELEGRAM_BOT_TOKEN` sesaat atau gunakan server tiruan lewat
`TELEGRAM_API_BASE_URL`).

1. **Melihat pengingat dalam aplikasi** (data awal sudah berisi 5 notifikasi H-1 untuk
   `APP_NOW=2026-10-15T08:00:00+07:00`): masuk sebagai `mhs064@remindu.test` /
   `RemindU-Demo-2026`. Di `/dashboard` muncul kartu **Pengingat H-1** untuk `A004532`
   "Latihan Tren Penjualan" (tenggat 16 Okt 2026, 08.00 WIB). Buka detailnya: seksi
   "Pengingat & integrasi Telegram" menampilkan kanal Dalam aplikasi `Terkirim` dan
   Telegram `Tidak diantrikan` (akun belum menautkan Telegram).
2. **Menjalankan cron manual** (PowerShell, tanpa mencetak secret):
   ```powershell
   $secret = ((Get-Content .env.local | Select-String '^CRON_SECRET=').ToString() -split '=', 2)[1]
   Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/cron/pengingat -Headers @{ Authorization = "Bearer $secret" }
   ```
   Untuk `APP_NOW` default hasilnya `totalNotifikasiBaru = 0` dan `telegram.diproses = 0`
   (idempoten — 5 notifikasi H-1 sudah ada). Tanpa header / header salah → 401.
3. **Variasi waktu**: hentikan dev server lalu jalankan dengan override, misalnya
   `$env:APP_NOW='2026-10-17T12:00:00+07:00'; npm run dev` → cron manual membuat 38
   pengingat H-3 baru (`A004537–A004578`); `APP_NOW='2026-10-19T12:00:00+07:00'` → 18
   pengingat H-1 baru (`A004538–A004577`). Notifikasi yang sudah dibuat bersifat
   permanen di database (kunci anti-duplikat). Setelah selesai, `Remove-Item Env:APP_NOW`
   dan jalankan ulang server. Ingat bahwa token sesi mengikuti `APP_NOW`, jadi login
   ulang setelah override berubah.
4. **Menautkan Telegram**: buka `/dashboard/profil`, klik **Buat kode tautan**; kode
   berlaku 15 menit (mis. "Berlaku sampai 15 Okt 2026, 08.15 WIB"). Buka bot di
   Telegram lewat tombol deep link atau kirim `/start <kode>` ke bot. Setelah webhook
   menerima pesan, muat ulang Profil: status menjadi **Tertaut** dan detail tugas
   menampilkan kanal Telegram untuk pengingat berikutnya. Kode kedaluwarsa/sudah
   dipakai ditolak (balasan statis, tanpa menautkan). Untuk menguji lokal tanpa Telegram
   asli, kirim POST langsung ke `/api/telegram/webhook` dengan header
   `X-Telegram-Bot-Api-Secret-Token` dan payload update `message.chat.type = "private"`
   berisi `/start <kode>`.
5. **Mendaftarkan webhook Telegram** (sekali, setelah deploy; jangan mencetak token):
   ```powershell
   $token = ((Get-Content .env.local | Select-String '^TELEGRAM_BOT_TOKEN=').ToString() -split '=', 2)[1]
   $rahasia = ((Get-Content .env.local | Select-String '^TELEGRAM_WEBHOOK_SECRET=').ToString() -split '=', 2)[1]
   Invoke-RestMethod -Method Post -Uri "https://api.telegram.org/bot$token/setWebhook" -ContentType 'application/json' -Body (@{ url = 'https://<domain-vercel>/api/telegram/webhook'; secret_token = $rahasia; allowed_updates = @('message') } | ConvertTo-Json)
   ```
   Isi `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `CRON_SECRET`, dan
   `TELEGRAM_BOT_USERNAME` (opsional) juga di Environment Variables Vercel.
6. **Putuskan tautan**: di `/dashboard/profil` klik **Putuskan tautan**; pengingat
   berikutnya untuk akun itu tidak lagi mengantrekan kanal Telegram.

## Tahap 6 — Landing page, ruang dosen & unggah tugas

Migrasi aditif `migrations/0003_tahap6_dosen_pengumpulan.sql` (sudah diterapkan, jangan
diubah) menambah:

| Objek | Isi |
|---|---|
| `remindu.dosen` | 3 akun dosen demo (`D001`–`D003`, email unik, hash bcrypt) |
| `remindu.dosen_kelas` | pemetaan dosen → 4 kelas ampu (12 baris: Data K01–K04, Bisnis K05–K08, Teknologi K09–K12) |
| `remindu.tugas_dosen` | pembuat tugas baru (`id_tugas` PK/FK, `id_dosen`, `dibuat_pada`) |
| `remindu.pengumpulan_berkas` | metadata + isi berkas (`id_unggah` PK/FK 1:1 dengan `pengumpulan`, `nama_berkas`, `tipe_berkas`, `ukuran_byte` 1–2.097.152, `isi_base64`) |
| sequence `nomor_tugas_baru`, `nomor_unggah_baru` | nomor tugas baru (`B0001`…) dan id unggah (`UB000001`…) |

Data dummy dosen diisi oleh `npm run db:seed-dosen` (idempoten) dan diperiksa
`npm run db:verifikasi-tahap6` (read-only). Tabel asli dan data Tahap 2–5 tidak diubah.

### Akun dosen demo

Semua memakai sandi `RemindU-Demo-2026`:

| ID | Nama | Email | Bidang | Kelas ampu |
|---|---|---|---|---|
| `D001` | Dr. Bimo Aryasatya, M.Kom. | `dosen.data@remindu.test` | Data | K01–K04 |
| `D002` | Dr. Sekar Ayu Wulandari, M.M. | `dosen.bisnis@remindu.test` | Bisnis | K05–K08 |
| `D003` | Dr. Yudha Pranata, M.T. | `dosen.teknologi@remindu.test` | Teknologi | K09–K12 |

### Landing page & login

- `/` adalah landing page statis (build: `○` Static) berisi header dengan logo
  Universitas Bakrie + tombol **Masuk**
  → `/login`, hero, ilustrasi pengingat H-3/H-1, 4 fitur, 3 langkah, daftar akun demo
  mahasiswa & dosen, dan footer. Tetap tampil walau pengunjung sudah punya cookie sesi.
- `/login` menampilkan form masuk + daftar akun demo (3 mahasiswa + 3 dosen) dan tautan
  kembali ke `/`. Login berhasil mengarahkan mahasiswa ke `/dashboard` dan dosen ke
  `/dosen`; `PanelLogin` juga mengarahkan sesi valid sesuai perannya.
- Semua header (publik, mahasiswa, dosen, skeleton memuat sesi) memakai komponen logo
  bersama `src/components/LogoBakrie.tsx` (membaca `public/Bakrie University.png`);
  favicon tab browser diatur lewat `metadata.icons` di `src/app/layout.tsx` ke berkas
  yang sama, dan `src/app/icon.svg` (ikon "R" lama) sudah dihapus.

### Ruang dosen (`/dosen`)

- Hanya bisa dibuka dosen (`wajibDosen()`); mahasiswa dialihkan ke `/dashboard`, dan
  dosen yang membuka `/dashboard*` dialihkan ke `/dosen`.
- Form **Terbitkan tugas baru**: kelas tujuan (hanya kelas yang diampu), mata kuliah
  (hanya MK kelas terpilih), jenis (`Analisis`, `Laporan`, `Latihan`, `Proyek`), judul
  (3–120 karakter), tenggat `datetime-local` ditafsirkan WIB (harus > `getNow()`),
  estimasi pengerjaan (bilangan bulat 1–24 jam).
- Validasi klien + server (`src/lib/validasi-tugas-baru.ts`). Penerbitan dijalankan
  dalam satu pernyataan SQL CTE atomik (`src/lib/dosen.ts`) yang memeriksa ulang kelas
  diampu, MK sekelas, kelas punya mahasiswa, judul unik per kelas
  (`lower(btrim(judul))`, tanpa membedakan huruf besar-kecil/spasi tepi), tenggat, dan
  estimasi; lalu membuat:
  - `tugas` (`id_tugas` berikutnya `B0001`, `B0002`, …, `waktu_terbit = now`),
  - `tugas_detail` (judul + MK) dan `tugas_dosen` (`dibuat_pada = waktu_terbit`),
  - 21 `penugasan` (`<id_tugas>-01` … `-21`, urut `id_mahasiswa`) + 21
    `penugasan_mahasiswa` untuk seluruh mahasiswa kelas tersebut.
  Sequence nomor hanya terpakai bila semua validasi lolos. Sukses → redirect
  `/dosen?terbit=<id_tugas>` + banner "Tugas berhasil diterbitkan."; daftar tugas dosen
  menampilkan ID, jenis, kelas, judul, MK, tenggat WIB, estimasi, jumlah mahasiswa, dan
  jumlah sudah mengumpulkan as-of `now`.

### Unggah tugas mahasiswa

- Form **Kumpulkan tugas** hanya tampil di detail tugas selama belum ada pengumpulan
  `Berhasil` as-of `now` (`waktuKumpul === null`). Setelah berhasil, form hilang dan
  unggah ulang terkunci.
- Batas berkas: **maks. 2 MB** (2.097.152 byte), tidak kosong. Format/ekstensi:
  `pdf, doc, docx, ppt, pptx, xls, xlsx, txt, zip, png, jpg, jpeg` (tipe MIME
  ditentukan dari ekstensi). `next.config.ts` menaikkan `serverActions.bodySizeLimit`
  ke `3mb` agar berkas 2 MB + overhead multipart muat; ukuran sebenarnya dicek ulang di
  server.
- Tugas yang sudah lewat tenggat tetap bisa dikumpulkan dan tercatat **Terlambat
  dikumpulkan** (dengan peringatan sebelum mengunggah).
- `kumpulkanTugas` (Server Action) memvalidasi klien + server, lalu `simpanPengumpulan`
  menyimpan `pengumpulan` (`hasil='Berhasil'`, `waktu_unggah=now`, `id_unggah` `UB000001`…)
  dan `pengumpulan_berkas` (`isi_base64`) sekaligus dalam satu transaksi (`sql.transaction`
  + `pg_advisory_xact_lock` per penugasan). Hanya berhasil bila penugasan milik mahasiswa
  login, tugas sudah terbit, dan belum ada `Berhasil` as-of `now`.
- Sukses → redirect `?unggah=berhasil` + banner "Pengumpulan berhasil disimpan."; kartu
  status dan riwayat menampilkan nama & ukuran berkas (isi `isi_base64` tidak pernah
  dikirim ke UI). Riwayat lama tanpa berkas diberi badge **Data simulasi**.

### ID & penomoran baru

- `id_tugas`: `B0001`, `B0002`, … (`sequence remindu.nomor_tugas_baru`).
- `id_penugasan`: `<id_tugas>-01` … `-21` (21 mahasiswa kelas diurutkan `id_mahasiswa`).
- `id_unggah`: `UB000001`, … (`sequence remindu.nomor_unggah_baru`).
- Data uji `T-01..T-03` / `P-01..P-50` tetap tidak pernah tampil di UI dan tidak ikut
  diproses skrip data/verifikasi Tahap 2 (difilter lewat `tugasTahap2`/`penugasanTahap2`).

File utama Tahap 6: `src/app/page.tsx`, `src/app/login/*`,
`src/components/HeaderDosen.tsx`, `src/lib/sesi.ts`, `src/lib/auth.ts`,
`src/lib/berkas-pengumpulan.ts`, `src/lib/pengumpulan.ts`,
`src/app/(app)/dashboard/tugas/[idPenugasan]/{page.tsx,actions.ts,form-kumpulkan.tsx,status-kumpulkan.ts}`,
`src/lib/validasi-tugas-baru.ts`, `src/lib/dosen.ts`,
`src/app/dosen/{layout.tsx,page.tsx,actions.ts,form-terbitkan-tugas.tsx,status.ts}`,
`scripts/seed-dosen.ts`, `scripts/lib/verifikasi-tahap6.ts`,
`scripts/verifikasi-tahap6.ts`, `migrations/0003_tahap6_dosen_pengumpulan.sql`.

### Uji cepat Tahap 6

1. `npm run db:seed-dosen` lalu `npm run db:verifikasi` / `npm run db:verifikasi-tahap6`.
2. Buka `/` tanpa login: cek landing page & tombol **Masuk** → `/login`.
3. Masuk sebagai `dosen.data@remindu.test` / `RemindU-Demo-2026` → diarahkan ke `/dosen`.
   Terbitkan tugas, misalnya kelas `Data A · K01`, mata kuliah `DATA101 · Pengantar
   Analisis Data`, jenis `Laporan`, judul `Latihan Uji Coba Basis Data`, tenggat
   `2026-10-20T23:59`, estimasi `2` → muncul banner dan ID baru `B0001`. Cek tugas muncul
   di `/dashboard` milik `mhs001@remindu.test` (K01) dengan tautan
   `/dashboard/tugas/B0001-01`.
4. Masuk sebagai `mhs001@remindu.test` (K01), buka tugas baru `B0001-01` di atas, lalu
   unggah berkas ≤ 2 MB (mis. PDF). Sebelum mengunggah, coba berkas `.exe` atau > 2 MB →
   ditolak. Setelah sukses: banner "Pengumpulan berhasil disimpan.", status **Tepat
   waktu**, form hilang, nama & ukuran berkas tampil di kartu status dan riwayat; halaman
   dosen menampilkan "1 dari 21".
5. Tugas lama yang sudah berstatus Berhasil (mis. `A000262` milik `mhs001`) tetap
   terkunci tanpa form; tugas lama yang lewat tenggat (mis. `A003009` milik `mhs002`)
   masih menampilkan form dengan peringatan dan hasilnya tercatat **Terlambat
   dikumpulkan**.
6. Uji peran: mahasiswa membuka `/dosen` → dialihkan ke `/dashboard`; dosen membuka
   `/dashboard` → dialihkan ke `/dosen`; tombol **Keluar** menghapus cookie sesi.
7. Uji waktu: jalankan server dengan `APP_NOW` setelah tenggat tugas (mis.
   `2026-10-25T08:00:00+07:00`); unggahan mahasiswa tercatat "Terlambat dikumpulkan" dan
   pada server dengan waktu default unggahan bertanggal masa depan itu diabaikan
   (mahasiswa masih melihat form, hitungan dosen tidak bertambah).

## Tahap 7 — Persiapan & panduan deploy ke Vercel (Hobby)

Aplikasi siap di-deploy ke **Vercel Hobby**: 1 region fungsi, cron maksimal sekali per
hari, durasi fungsi default & maksimal 300 detik, body request 4,5 MB. Tidak ada
perubahan skema database pada tahap ini; migrasi `0001`–`0003` dan seluruh data sudah
ada di Neon dan **tidak** dijalankan saat build/deploy.

### Ringkasan kesiapan produksi

| Berkas | Perubahan Tahap 7 |
|---|---|
| `vercel.json` | `$schema`, `regions: ["sin1"]` (Singapura, dekat Neon region `ap-southeast-1`; Hobby hanya boleh 1 region), cron `/api/cron/pengingat` jadwal `0 1 * * *` (UTC). |
| `package.json` | `engines.node: "24.x"` agar build & fungsi memakai Node 24 (sama dengan lokal; Vercel default 26.x dan bisa berubah). |
| `next.config.ts` | `poweredByHeader: false` + header keamanan untuk semua rute: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (kamera/mikrofon/lokasi mati). `serverActions.bodySizeLimit: "3mb"` tetap di bawah batas body Vercel 4,5 MB (berkas tugas maks. 2 MB). |
| `.env.example` | Daftar lengkap env + catatan; `TELEGRAM_API_BASE_URL` khusus uji lokal dan tidak boleh diisi di Vercel. |

Yang sudah sesuai dan tidak perlu diubah:

- `/api/cron/pengingat` dan `/api/telegram/webhook` membandingkan rahasia secara
  timing-safe, membalas 503 bila env rahasia kosong, 401 bila salah, ber-`Cache-Control:
  no-store`, dan tidak pernah memuat token/`chat_id`.
- Sesi: cookie `remindu_sesi` ber-flag `HttpOnly`, `SameSite=Lax`, `Secure` di produksi;
  `src/proxy.ts` mengalihkan `/dashboard*` dan `/dosen*` tanpa cookie ke `/login`, lalu
  `src/lib/auth.ts` memvalidasi tanda tangan, masa berlaku, peran, dan keberadaan
  pengguna di database.
- Vercel Cron Hobby berjalan sekali sehari **dalam jam UTC terjadwal**: `0 1 * * *` =
  antara 08.00–08.59 WIB. Pengiriman cron best-effort (bisa terlewat/dipanggil ganda);
  siklus pengingat idempoten + klaim outbox atomik, kandidat maks. 500 per jenis dan
  outbox Telegram maks. 100 per siklus sehingga jauh di bawah batas durasi 300 detik.
- `/cek-koneksi` tetap publik sebagai diagnostik (status DB, nama database, versi
  PostgreSQL, jumlah baris 6 tabel asli, sumber waktu aplikasi) tanpa nilai env.

### Checklist deploy

- [ ] 1. Push kode ke GitHub (tanpa `.env.local`)
- [ ] 2. Import repo di Vercel, isi Environment Variables, Deploy
- [ ] 3. Daftarkan webhook Telegram (`setWebhook`)
- [ ] 4. Verifikasi landing, login dosen & mahasiswa, guard peran
- [ ] 5. Cek cron di dashboard Vercel + uji manual endpoint cron

### 1. Push kode ke GitHub

Disarankan menjadikan folder `remindu-app` sebagai root repo agar yang di-deploy hanya
aplikasi Next.js (bukan dataset xlsx/`import.py` di folder induk). Dari `remindu-app`:

```powershell
git init
git add .
git status            # pastikan .env.local, .next, node_modules TIDAK ikut
git commit -m "RemindU Tahap 1-7"
git branch -M main
git remote add origin https://github.com/<akun>/<repo>.git
git push -u origin main
```

- `.gitignore` sudah mengabaikan `.env*` kecuali `.env.example`, `.next`, `node_modules`,
  `.vercel`, dan `*.tsbuildinfo`. **Jangan pernah** meng-commit `.env.local`.
- Bila yang di-push adalah folder induk (`remindu-db`), atur **Root Directory** proyek
  Vercel ke `remindu-app`. Bila `remindu-app` sendiri root repo, biarkan `./`.

### 2. Import proyek & Environment Variables di Vercel

1. Buka `https://vercel.com/new` → **Import Git Repository** → pilih repo → **Import**.
2. Pengaturan build (biarkan default):
   - Framework Preset: **Next.js** (terdeteksi otomatis)
   - Root Directory: `./` (repo = isi `remindu-app`) atau `remindu-app` (repo = folder induk)
   - Build Command `next build`, Output Directory `.next`, Install Command `npm install`
   - Node.js Version mengikuti `engines.node` → **24.x** (bisa dicek di Settings → Build
     and Deployment → Node.js Version)
   - Region fungsi mengikuti `vercel.json` → **sin1** (cek di Settings → Functions →
     Function Regions)
3. Di bagian **Environment Variables**, tambahkan untuk environment **Production**
   (boleh juga Preview):

   | Key | Wajib | Nilai & catatan |
   |---|---|---|
   | `DATABASE_URL` | ya | Connection string Neon ber-pooler (sama seperti `.env.local`). |
   | `SESSION_SECRET` | ya | String acak minimal 32 karakter (disarankan hex 64). Boleh berbeda dari `.env.local`. |
   | `CRON_SECRET` | ya | String acak huruf/angka (mis. hex 64), tanpa spasi/baris baru. Vercel Cron mengirim `Authorization: Bearer <nilai>` otomatis. |
   | `TELEGRAM_BOT_TOKEN` | ya (kirim Telegram) | Token bot dari @BotFather. Bila kosong, kanal Telegram berstatus `dilewati` dan pengingat dalam aplikasi tetap berjalan. |
   | `TELEGRAM_WEBHOOK_SECRET` | ya (webhook) | String acak huruf/angka/`_`/`-` (mis. hex 64). Harus sama dengan `secret_token` saat `setWebhook`. |
   | `TELEGRAM_BOT_USERNAME` | opsional | Username bot tanpa `@` untuk tombol deep link di `/dashboard/profil`. |
   | `APP_NOW` | opsional | Lihat [Mode waktu di produksi](#mode-waktu-di-produksi-app_now) di bawah. |
   | `TELEGRAM_API_BASE_URL` | **jangan diisi** | Hanya untuk server tiruan saat uji lokal. |

   - Paling praktis: salin nilai dari `.env.local` (sudah berisi semua key) ke Environment
     Variables Vercel agar skrip `setWebhook` dan uji cron di bawah memakai nilai yang
     sama dengan yang ada di Vercel.
   - Jangan menambahkan prefix `NEXT_PUBLIC_` pada variabel rahasia mana pun.
4. Klik **Deploy** dan tunggu build selesai. Build hanya menjalankan `next build`; tidak
   ada migrasi/seed database. Di log build pastikan tidak ada error dan rute utama
   tampil (mis. `○ /` statis, `◐ /dashboard`, `◐ /dosen`, `◐ /login`,
   `ƒ /api/cron/pengingat`, `ƒ /api/telegram/webhook`).
5. Catat domain produksi (`https://<nama-proyek>.vercel.app` atau domain kustom) untuk
   langkah berikutnya.

> **Penting:** Environment Variables hanya berlaku untuk deployment **baru**. Setelah
> menambah atau mengubah env di Vercel, klik **Redeploy** pada deployment produksi (atau
> push commit baru). Deployment lama tetap memakai nilai lama.

#### Mode waktu di produksi (`APP_NOW`)

Pilih salah satu sebelum deploy (boleh diubah nanti + Redeploy):

| Mode | Nilai `APP_NOW` | Perilaku |
|---|---|---|
| **Demo** (disarankan untuk MVP/presentasi) | `2026-10-15T08:00:00+07:00` | Tampilan & status sama dengan demo lokal: `mhs067@remindu.test` melihat `B0001-04` sudah dikumpulkan dengan berkas dan pengingat H-1 `A004535` (tenggat 16 Okt 2026, 08.00 WIB); dosen melihat `B0001` "1 dari 21". Karena jam dibekukan, sesi login (8 jam) dan kode tautan Telegram (15 menit) **tidak kedaluwarsa oleh jam nyata**; cron memakai 15 Okt 2026 08.00 WIB sebagai "sekarang" sehingga hasilnya 0 notifikasi baru berulang selama tidak ada tugas baru di jendela H-3/H-1. |
| **Jam nyata** | kosong | Sesi & kode kedaluwarsa normal dan cron mengikuti tanggal nyata. Semua tugas simulasi lama (tenggat Okt 2026) tampil **lewat tenggat**; untuk menguji pengingat/Telegram, terbitkan tugas baru dari `/dosen` dengan tenggat 1–3 hari ke depan. |

- **Uji Telegram end-to-end dalam mode demo:** tautkan akun di `/dashboard/profil`, lalu
  masuk sebagai `dosen.data@remindu.test`, terbitkan tugas untuk kelas yang memuat akun
  tersebut (mis. K04 untuk `mhs067`) dengan tenggat dalam jendela H-3 atau H-1 relatif
  terhadap 15 Okt 2026 08.00 WIB — mis. `2026-10-17T12:00` WIB (H-3) atau
  `2026-10-16T07:00` WIB (H-1) — lalu jalankan cron manual (langkah 5b) atau klik
  tombol **Jalankan Pengingat Sekarang** di `/dosen` (Tahap 8). Pengingat masuk ke akun
  tertaut dan pesan Telegram terkirim. Notifikasi yang dibuat bersifat permanen (kunci
  anti-duplikat).
- Masa berlaku sesi, kode tautan Telegram, dan jendela cron semuanya dihitung dari
  `APP_NOW`. Setelah mengubah `APP_NOW` (lokal maupun Vercel + Redeploy), login ulang;
  bila waktu dimundurkan, kode tautan lama yang belum terpakai bisa kembali valid.
- Pilihan mode tidak mengubah data di database.

### 3. Daftarkan webhook Telegram (`setWebhook`)

Lakukan sekali setelah deploy sukses (ulangi bila domain berubah). Gunakan domain
**produksi**, bukan URL preview/deployment. Pastikan Settings → Deployment Protection
tidak diset **All Deployments** (Standard Protection tidak melindungi domain produksi,
jadi webhook & cron di domain produksi tetap dapat diakses). Jalankan di PowerShell dari
folder `remindu-app` (token tidak dicetak; pastikan nilai di `.env.local` sama dengan
Environment Variables Vercel):

```powershell
$token   = ((Get-Content .env.local | Select-String '^TELEGRAM_BOT_TOKEN=').ToString() -split '=', 2)[1]
$rahasia = ((Get-Content .env.local | Select-String '^TELEGRAM_WEBHOOK_SECRET=').ToString() -split '=', 2)[1]
$domain  = 'https://<domain-vercel>'   # tanpa garis miring di akhir

try {
  $hasil = Invoke-RestMethod -Method Post `
    -Uri "https://api.telegram.org/bot$token/setWebhook" `
    -ContentType 'application/json' `
    -Body (@{ url = "$domain/api/telegram/webhook"; secret_token = $rahasia; allowed_updates = @('message') } | ConvertTo-Json) `
    -ErrorAction Stop
  "setWebhook ok=$($hasil.ok) - $($hasil.description)"
} catch {
  $kode = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 'jaringan' }
  "setWebhook gagal: $kode (periksa token/jaringan)"
}

$info = Invoke-RestMethod -Uri "https://api.telegram.org/bot$token/getWebhookInfo"
"url=$($info.result.url) pending=$($info.result.pending_update_count) lastError=$($info.result.last_error_message)"
```

- Hasil diharapkan: `setWebhook ok=True - Webhook was set`, lalu `url` menunjuk ke
  `https://<domain-vercel>/api/telegram/webhook`, `pending=0`, `lastError=` kosong.
- `lastError` berisi **401** → `TELEGRAM_WEBHOOK_SECRET` di Vercel tidak sama dengan
  `secret_token`; **503** → env `TELEGRAM_WEBHOOK_SECRET` belum diisi di Vercel.
  Perbaiki env lalu **Redeploy**, kemudian jalankan ulang `setWebhook`.
- Uji tautan: `/dashboard/profil` → **Buat kode tautan** → kirim `/start <kode>` ke bot
  (atau klik tombol deep link) → muat ulang Profil, status menjadi **Tertaut**.

### 4. Verifikasi pasca-deploy

Ganti `https://<domain-vercel>` dengan domain produksi.

1. **Landing & diagnostik:** buka `/` → landing statis dengan tombol **Masuk** →
   `/login`. Buka `/cek-koneksi` → Database **Terhubung**, sumber waktu sesuai mode
   (`APP_NOW (demo)` atau `Jam sistem`).
2. **Akun dosen:** masuk `dosen.data@remindu.test` / `RemindU-Demo-2026` → diarahkan ke
   `/dosen` (Dr. Bimo Aryasatya, M.Kom., D001, kelas ampu K01–K04). Daftar tugas memuat
   `B0001` "laporan analisis data" (K04, MK015) dengan **1 dari 21** sudah mengumpulkan
   (selama belum ada perubahan data lain).
3. **Akun mahasiswa:** keluar, lalu masuk `mhs067@remindu.test` / `RemindU-Demo-2026` →
   `/dashboard` (Mochammad Jibril Alfathar, K04): tampil pengingat **H-1** untuk
   `A004535` "Latihan Tren Penjualan"; buka `B0001-04` → sudah dikumpulkan dengan
   berkas, form unggah tidak muncul. (Di mode jam nyata, tugas lama berstatus lewat
   tenggat.)
4. **Guard peran & logout:** saat login mahasiswa buka `/dosen` → dialihkan ke
   `/dashboard`; saat login dosen buka `/dashboard` → dialihkan ke `/dosen`; tanpa sesi
   buka `/dashboard` atau `/dosen` → dialihkan ke `/login`. Tombol **Keluar** menghapus
   sesi. Di DevTools, cookie `remindu_sesi` ber-flag `Secure`, `HttpOnly`, `SameSite=Lax`.

### 5. Cek cron pengingat di produksi

**a. Dashboard Vercel:** buka proyek → **Observability → Schedules → tab Cron Jobs**.
Terlihat job `/api/cron/pengingat` dengan jadwal `0 1 * * *` (UTC). Klik **View Logs**
untuk melihat eksekusi harian (`GET /api/cron/pengingat` berstatus 200). Di Hobby, cron
berjalan sekali sehari dalam jam UTC terjadwal, jadi eksekusi otomatis pertama paling
cepat pukul 08.00 WIB berikutnya setelah deploy.

**b. Uji manual (tanpa menunggu jadwal):**

```powershell
$cron   = ((Get-Content .env.local | Select-String '^CRON_SECRET=').ToString() -split '=', 2)[1]
$domain = 'https://<domain-vercel>'

# 1) Tanpa header Authorization -> harus 401 {"ok":false,...}
try {
  Invoke-WebRequest -Uri "$domain/api/cron/pengingat" -UseBasicParsing -ErrorAction Stop | Out-Null
  "TANPA HEADER: tidak ditolak (periksa ulang)"
} catch {
  "tanpa header: HTTP $([int]$_.Exception.Response.StatusCode)"
}

# 2) Dengan header Bearer -> 200 + ringkasan jumlah
Invoke-RestMethod -Uri "$domain/api/cron/pengingat" -Headers @{ Authorization = "Bearer $cron" }
```

- Hasil diharapkan pada kondisi data saat ini + mode demo `APP_NOW=2026-10-15T08:00:00+07:00`:
  tanpa header → `HTTP 401`; dengan header → `ok = True`, `totalNotifikasiBaru = 0`,
  `telegram.diproses = 0` (5 notifikasi H-1 sudah ada; siklus idempoten). Panggilan
  kedua tetap `0`.
- Bila `CRON_SECRET` di Vercel berbeda dari `.env.local`, pakai nilai dari Vercel tanpa
  mencetaknya di layar/chat; header juga bisa diuji dari perangkat lain untuk memastikan
  endpoint benar-benar terlindungi.

**c. Uji positif (opsional, sekaligus uji Telegram):** ikuti langkah "Uji Telegram
end-to-end dalam mode demo" di atas (atau, di mode jam nyata, terbitkan tugas dengan
tenggat 1–3 hari ke depan), lalu jalankan ulang perintah (2) atau klik tombol
**Jalankan Pengingat Sekarang** di `/dosen` (Tahap 8). Ringkasan menampilkan
`totalNotifikasiBaru` > 0 dan `telegram.terkirim` > 0 bila akun tertaut, dan pesan masuk
ke chat Telegram mahasiswa. Cron berikutnya kembali `0` untuk pasangan penugasan–jenis
yang sama.

### 6. Catatan operasional

- **Redeploy setelah mengubah env:** berlaku untuk `APP_NOW`, rotasi rahasia, maupun
  perbaikan token.
- **Rotasi rahasia:** `SESSION_SECRET` baru → semua sesi lama tidak valid (login ulang).
  `CRON_SECRET` baru → Redeploy (Vercel otomatis mengirim nilai baru). Sedang
  `TELEGRAM_WEBHOOK_SECRET` baru → Redeploy lalu `setWebhook` ulang dengan `secret_token`
  baru. `TELEGRAM_BOT_TOKEN` dicabut lewat @BotFather (`/revoke`) → perbarui env,
  Redeploy, lalu `setWebhook` ulang.
- **Bot diam / pengingat Telegram tidak terkirim:** cek `getWebhookInfo`
  (`last_error_message`), log fungsi di Vercel (**Observability → Logs**), status akun di
  `/dashboard/profil` (harus **Tertaut**), nilai `TELEGRAM_BOT_TOKEN` dan
  `TELEGRAM_WEBHOOK_SECRET`, serta pastikan `TELEGRAM_API_BASE_URL` tidak diset.
- **Database:** jangan menjalankan migrasi/seed dari Vercel; semua migrasi (`0001`–`0003`)
  dan seed sudah diterapkan ke Neon dari lokal. Skema tidak diubah saat build/deploy.
- **Rahasia:** jangan pernah menempelkan isi `.env.local`, token bot, `CRON_SECRET`,
  `TELEGRAM_WEBHOOK_SECRET`, atau `chat_id` di chat, log, issue, maupun screenshot.

## Tahap 8 — Tombol picu pengingat manual di ruang dosen

Cron Vercel Hobby hanya berjalan sekali sehari, sedangkan demo presentasi butuh
pengingat yang langsung diproses. Halaman `/dosen` kini memiliki kartu **Pengingat
otomatis H-3/H-1** (badge **Alat demo**) berisi tombol **Jalankan Pengingat Sekarang**
yang memicu satu siklus pengingat yang sama dengan cron tanpa menunggu jadwal. Tidak ada
perubahan skema database atau file migrasi pada tahap ini.

### Cara kerja

- **Server Action `picuPengingatManual`** (`src/app/dosen/actions.ts`):
  - Diawali `wajibDosen()` — tanpa sesi dialihkan ke `/login`, sesi mahasiswa dialihkan
    ke `/dashboard` (pemeriksaan yang sama juga menjaga halaman `/dosen`). Pemanggilan
    langsung endpoint Server Action dengan cookie mahasiswa tetap ditolak
    (`x-action-redirect: /dashboard`) tanpa menjalankan siklus.
  - Membaca waktu dari `getNow()` (menghormati `APP_NOW`), lalu memanggil
    `jalankanSiklusPengingat(now)` dari `src/lib/notifikasi/orkestrator.ts` — siklus
    yang sama dengan `GET/POST /api/cron/pengingat`. **Tidak** memakai atau mengirim
    `CRON_SECRET` ke klien; rahasia tetap hanya di server.
  - Idempoten & aman dipanggil berulang/bersamaan: notifikasi memakai
    `ON CONFLICT (id_penugasan, jenis) DO NOTHING` dan outbox Telegram diklaim atomik.
    Siklus mencakup seluruh mahasiswa (bukan hanya kelas dosen yang menekan tombol).
  - Setelah selesai: `revalidatePath("/dosen")` dan `revalidatePath("/dashboard", "layout")`.
  - Galat waktu (`APP_NOW` tidak valid) atau galat server ditangkap, dicatat aman di log
    server, dan dikembalikan sebagai pesan generik di halaman.
- **Ringkasan hasil** ditampilkan langsung di kartu (komponen klien `TombolPicuPengingat`
  dengan `useActionState`):
  - empat angka utama: **Notifikasi H-3 baru**, **Notifikasi H-1 baru**, **Telegram
    terkirim**, **Telegram dilewati**;
  - waktu acuan WIB, total notifikasi baru, antrean Telegram diproses/diantrikan/gagal;
  - keterangan bila tidak ada pengingat baru (idempoten), tidak ada penerima Telegram
    tertaut, atau ada pesan Telegram dilewati.
  - Tombol dinonaktifkan dan berubah menjadi "Menjalankan siklus pengingat…" selama
    proses berjalan.
- Tidak memerlukan Environment Variable baru di Vercel: memakai env server yang sudah
  ada (`DATABASE_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `APP_NOW`, dll.).
  Setelah push ke GitHub dan Vercel otomatis melakukan redeploy, tombol langsung tersedia
  di `/dosen`.

File utama: `src/app/dosen/{actions.ts,status.ts,tombol-picu-pengingat.tsx,page.tsx}`.

### Uji cepat Tahap 8

1. Masuk sebagai dosen (mis. `dosen.data@remindu.test` / `RemindU-Demo-2026`); di
   `/dosen` tampil kartu **Pengingat otomatis H-3/H-1** di atas form terbitkan tugas.
2. Klik **Jalankan Pengingat Sekarang**. Pada data saat ini + `APP_NOW` demo
   (`2026-10-15T08:00:00+07:00`) hasilnya: H-3 baru `0`, H-1 baru `0`, Telegram terkirim
   `0`, dilewati `0`, total notifikasi baru `0`, antrean Telegram diproses `0` dengan
   keterangan idempoten. Klik ulang tetap `0` (tidak ada notifikasi atau pesan ganda).
3. Uji pengingat baru + Telegram: tautkan akun Telegram mahasiswa di `/dashboard/profil`,
   lalu terbitkan tugas untuk kelasnya dengan tenggat dalam jendela H-3
   (`24 jam < sisa <= 72 jam` dari `APP_NOW`) atau H-1 (`0 < sisa <= 24 jam`), mis.
   `2026-10-17T12:00` WIB untuk H-3. Klik **Jalankan Pengingat Sekarang** → angka
   notifikasi baru bertambah (21 untuk satu kelas), akun tertaut menerima pesan Telegram
   (`Telegram terkirim` bertambah), dan klik berikutnya kembali `0` untuk pasangan
   penugasan–jenis tersebut. Notifikasi yang dibuat bersifat permanen (anti-duplikat).
4. Uji hak akses: tanpa login `/dosen` → `/login`; login mahasiswa lalu buka `/dosen` →
   dialihkan ke `/dashboard` dan kartu pengingat tidak tampil.

## Skrip

| Perintah | Kegunaan |
|---|---|
| `npm run dev` | Server pengembangan |
| `npm run build` | Build produksi |
| `npm run start` | Menjalankan hasil build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Cek tipe TypeScript |
| `npm run db:migrasi` | Menerapkan file migrasi baru di `migrations/` (satu transaksi per file, tercatat di `remindu.migrasi`) |
| `npm run db:seed` | Mengisi data dummy Tahap 2 (idempoten, aman diulang) |
| `npm run db:seed-dosen` | Mengisi 3 akun dosen demo + pemetaan 12 kelas ampu (idempoten) |
| `npm run db:verifikasi` | Memeriksa data dummy Tahap 2 + Tahap 6 (read-only) |
| `npm run db:verifikasi-tahap6` | Memeriksa khusus data Tahap 6 (read-only) |
