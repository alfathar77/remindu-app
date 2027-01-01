# Arsitektur Notifikasi RemindU (Tahap 5 — sudah diimplementasikan)

Dokumen ini menjelaskan rancangan dan implementasi pengingat otomatis H-3/H-1
(mencakup pengingat dalam aplikasi dan integrasi Telegram Bot). Implementasi
berada di `src/lib/notifikasi/`, migrasi aditif di
`migrations/0002_tahap5_notifikasi.sql`, dan route handler di
`src/app/api/cron/pengingat/route.ts` serta `src/app/api/telegram/webhook/route.ts`.

## 1. Prinsip yang dipegang

- Semua penentuan jadwal dan status memakai `getNow()` (`src/lib/waktu.ts`),
  sehingga konsisten saat `APP_NOW` di-override untuk demo.
- Hanya penugasan reguler yang terpetakan lewat `penugasan_mahasiswa` yang
  menjadi kandidat. Data uji `T-01..T-03`, penugasan `P-xx`, dan turunannya
  tidak pernah masuk kandidat notifikasi maupun tampilan.
- Status "sudah mengumpulkan" dihitung **as-of now**: hanya baris
  `pengumpulan` dengan `hasil = 'Berhasil'` dan `waktu_unggah <= getNow()`
  yang dianggap selesai.
- 6 tabel asli tidak diubah isinya. Tabel `pengingat` yang ada tetap menjadi
  riwayat simulasi (`percobaan` 1–2, `UNIQUE (id_penugasan, percobaan)`) dan
  tidak dipakai fitur notifikasi.
- Notifikasi nyata dicatat di tabel baru lewat migrasi aditif
  `0002_tahap5_notifikasi.sql` (satu transaksi, tercatat di `remindu.migrasi`).

## 2. Pemisahan lapisan

Modul berada di `src/lib/notifikasi/`, terpisah dari autentikasi
(`src/lib/auth.ts`, `src/lib/sesi.ts`) dan dari akses data umum:

| Modul | Tanggung jawab |
|---|---|
| `jenis.ts` | Definisi jenis pengingat `H3`/`H1` dan batas jendela waktunya terhadap `tenggat`. |
| `pesan.ts` | Penyusun teks pengingat (judul, mata kuliah, tenggat WIB, sisa waktu as-of `now`). |
| `kandidat.ts` | Query read-only kandidat: penugasan reguler milik mahasiswa yang belum mengumpulkan as-of now, belum lewat tenggat, dan belum punya notifikasi untuk jenis tersebut. |
| `kanal/tipe.ts` | Kontrak `KanalNotifikasi` + DTO pesan (tanpa ketergantungan Telegram). |
| `kanal/dalam-aplikasi.ts` | Implementasi kanal in-app (pencatatan outbox di database agar tampil di dashboard). |
| `kanal/telegram.ts` | Implementasi kanal Telegram Bot API via `fetch` (`sendMessage`, `parse_mode: HTML`, teks di-escape). |
| `orkestrator.ts` | Menjalankan satu siklus pengingat secara idempoten per jenis + memproses outbox Telegram. |
| `telegram.ts` | DAL kode tautan (buat/klaim atomik), tautkan chat, putus tautan, dan deep link. Tidak pernah mengembalikan `chat_id` ke UI. |
| `webhook.ts` | Pemroses update webhook Telegram (`/start <kode>` di chat privat). |
| `baca.ts` | Query baca pengingat untuk dashboard dan detail tugas (tanpa `chat_id`). |

Kontrak kanal:

```ts
export type PesanNotifikasi = {
  idNotifikasi: string;
  idPenugasan: string;
  jenis: "H3" | "H1";
  idMahasiswa: string;
  judulTugas: string;
  namaMataKuliah: string;
  tenggat: Date;
  teks: string;
};

export type HasilKirim =
  | { status: "terkirim"; idPesanKanal?: string }
  | { status: "dilewati"; alasan: string }
  | { status: "gagal"; galat: string; bisaDiulang: boolean };

export interface KanalNotifikasi {
  nama: "dalam_aplikasi" | "telegram";
  kirim(pesan: PesanNotifikasi, penerima: PenerimaKanal): Promise<HasilKirim>;
}
```

## 3. Skema database (migrasi 0002, sudah diterapkan)

Semua tabel berada di schema `remindu`:

1. **`remindu.notifikasi`** — satu baris per pengingat per penugasan:
   - `id_notifikasi text PRIMARY KEY` (format `N-<idPenugasan>-<jenis>`)
   - `id_penugasan text NOT NULL REFERENCES remindu.penugasan`
   - `jenis text NOT NULL CHECK (jenis IN ('H3','H1'))`
   - `dibuat_pada timestamptz NOT NULL`
   - `UNIQUE (id_penugasan, jenis)` → kunci anti-duplikat saat cron berjalan
     ganda atau dijalankan ulang.
2. **`remindu.notifikasi_kanal`** (outbox per kanal):
   - `id text PRIMARY KEY` (`NK-<idPenugasan>-<jenis>-<kanal>`),
     `id_notifikasi text NOT NULL REFERENCES remindu.notifikasi`
   - `kanal text NOT NULL CHECK (kanal IN ('dalam_aplikasi','telegram'))`
   - `status text NOT NULL CHECK (status IN ('menunggu','mengirim','terkirim','gagal','dilewati'))`
   - `percobaan int NOT NULL DEFAULT 0 CHECK (percobaan >= 0)`,
     `bisa_diulang boolean NOT NULL DEFAULT true`, `waktu_kirim timestamptz`,
     `id_pesan_kanal text`, `galat text`
   - `UNIQUE (id_notifikasi, kanal)` → idempoten per kanal; indeks
     `(kanal, status)` untuk pemrosesan outbox.
   - Status `mengirim` adalah klaim sementara (lease) agar cron ganda tidak
     mengirim pesan yang sama dua kali; baris `gagal` dengan `bisa_diulang = true`
     dapat dicoba lagi pada siklus berikutnya selama `percobaan < 3`.
3. **`remindu.telegram_mahasiswa`** — tautan akun ke chat Telegram:
   - `id_mahasiswa text PRIMARY KEY REFERENCES remindu.mahasiswa`
   - `chat_id text NOT NULL UNIQUE`, `nama_pengguna text`, `aktif boolean`,
     `tertaut_pada timestamptz`
   - Tabel terpisah supaya tabel `mahasiswa` tidak diubah dan satu mahasiswa
     bisa mencabut/menautkan ulang chat tanpa memengaruhi akun login. Satu chat
     hanya tertaut ke satu mahasiswa.
4. **`remindu.telegram_kode_tautan`** — kode tautan sekali pakai:
   - `kode text PRIMARY KEY` (10 karakter dari alfabet
     `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`), `id_mahasiswa text NOT NULL REFERENCES
     remindu.mahasiswa`, `dibuat_pada`, `kedaluwarsa_pada` (dibuat + 15 menit),
     `dipakai_pada timestamptz NULL`, `CHECK (kedaluwarsa_pada > dibuat_pada)`.
   - Disimpan di database agar andal di lingkungan serverless (bukan di memori).

## 4. Aturan jendela & alur cron pengingat

Jendela dihitung dari selisih absolut `tenggat - now` dan saling eksklusif:

| Jenis | Kondisi | Arti status tugas |
|---|---|---|
| `H3` | `24 jam < sisa <= 72 jam` | Mendesak ≤3 hari (di luar kritis) |
| `H1` | `0 < sisa <= 24 jam` | Kritis ≤24 jam |

Kandidat: penugasan `penugasan_mahasiswa`, tugas `waktu_terbit <= now`,
`tenggat > now`, tidak ada `pengumpulan` `Berhasil` dengan `waktu_unggah <= now`,
dan belum ada `notifikasi` untuk `(id_penugasan, jenis)`.

Alur `jalankanSiklusPengingat(now)`:

1. Untuk tiap jenis (`H3`, `H1`), satu pernyataan SQL set-based (satu CTE)
   memilih kandidat, menyisipkan `notifikasi` dengan
   `ON CONFLICT (id_penugasan, jenis) DO NOTHING`, lalu membuat baris outbox:
   - `dalam_aplikasi` langsung berstatus `terkirim`;
   - `telegram` berstatus `menunggu` hanya bila mahasiswa punya tautan aktif.
   Batas aman: 500 kandidat per jenis per siklus.
2. Outbox Telegram diproses (maks. 100 baris per siklus): tiap baris diklaim
   atomik dengan `UPDATE ... SET status='mengirim', percobaan=percobaan+1 ...
   RETURNING` (syarat `menunggu`, atau `gagal` + `bisa_diulang = true`, dan
   `percobaan < 3`), sehingga pemanggil bersamaan tidak mengirim ganda.
3. `TELEGRAM_BOT_TOKEN` kosong → baris Telegram ditandai `dilewati` dengan alasan
   "Belum dikonfigurasi" tanpa panggilan jaringan. Galat sementara (jaringan/5xx/
   429) ditandai `gagal` + `bisa_diulang = true` (diulang maksimal 3 percobaan);
   galat permanen (mis. 400/403) ditandai `gagal` + `bisa_diulang = false` dan
   tidak diulang. Bila berhasil → `terkirim` + `waktu_kirim` + `id_pesan_kanal`.
4. Kegagalan Telegram tidak pernah membatalkan notifikasi dalam aplikasi.
5. `TELEGRAM_API_BASE_URL` (opsional, khusus pengujian) mengganti basis URL
   `https://api.telegram.org` agar pengujian bisa memakai server tiruan lokal.

Route handler `src/app/api/cron/pengingat/route.ts` menerima `GET` dan `POST`:

- `Authorization: Bearer <CRON_SECRET>` dibandingkan timing-safe; `CRON_SECRET`
  kosong → 503, header salah → 401, error internal → 500 (pesan generik).
- Sukses 200 dengan ringkasan: `{ ok: true, waktu, perJenis: { H3: {...}, H1: {...} },
  totalNotifikasiBaru, kanalDalamAplikasi, telegramDiantrikan, telegram: { diproses,
  terkirim, gagal, dilewati } }`. Token, `chat_id`, dan detail error mentah tidak
  pernah ada di respons/log.
- `vercel.json` menjadwalkan `0 1 * * *` (08.00 WIB) ke `/api/cron/pengingat`.

Hasilnya idempoten: pemanggilan cron berulang/bersamaan tidak menggandakan
notifikasi karena dijaga `UNIQUE (id_penugasan, jenis)` dan
`UNIQUE (id_notifikasi, kanal)`.

## 5. Integrasi Telegram Bot

- Hanya di server (`server-only`), memakai `fetch` ke Telegram Bot API tanpa
  pustaka tambahan. `parse_mode: HTML` dengan teks judul/mata kuliah di-escape.
- Env di `.env.local` / Environment Variables Vercel:
  `TELEGRAM_BOT_TOKEN` (wajib agar kanal Telegram mengirim),
  `TELEGRAM_WEBHOOK_SECRET` (wajib untuk webhook), `CRON_SECRET` (wajib cron),
  `TELEGRAM_BOT_USERNAME` (opsional, untuk tombol deep link di Profil).
  Tidak ada token/secret yang di-commit atau ditampilkan di chat/log/UI.
- Bila `TELEGRAM_BOT_TOKEN` kosong, kanal Telegram ditandai `dilewati`
  (alasan: belum dikonfigurasi) dan kanal in-app tetap berjalan.

Penautan akun (halaman `/dashboard/profil`):

1. Mahasiswa klik **Buat kode tautan** → server action `buatKodeTautan()` membuat
   kode acak 10 karakter (retry `ON CONFLICT DO NOTHING`), berlaku 15 menit dari
   `getNow()`, lalu menampilkan kode, waktu kedaluwarsa (WIB), instruksi
   `/start <kode>`, dan tombol deep link `https://t.me/<bot>?start=<kode>` bila
   `TELEGRAM_BOT_USERNAME` diisi.
2. Mahasiswa membuka bot dan mengirim `/start <kode>` (atau menekan deep link).
   Webhook `POST /api/telegram/webhook` memverifikasi header
   `X-Telegram-Bot-Api-Secret-Token` terhadap `TELEGRAM_WEBHOOK_SECRET` (secret
   kosong → 503, salah → 401, JSON rusak → 400).
3. Hanya chat privat dengan `/start <kode>` yang diproses: klaim kode secara
   atomik (`UPDATE ... WHERE kode = ... AND dipakai_pada IS NULL AND dibuat_pada
   <= now AND kedaluwarsa_pada > now RETURNING id_mahasiswa`), lalu tautkan chat
   lewat `db.batch` (`DELETE` tautan lain dengan `chat_id` sama, lalu `INSERT ...
   ON CONFLICT (id_mahasiswa) DO UPDATE`). Bot membalas pesan statis; bot tidak
   pernah menerima sandi RemindU.
4. **Putuskan tautan** menghapus baris `telegram_mahasiswa` milik akun tersebut.
   `chat_id` tidak pernah ditampilkan di UI, log, maupun respons API.

## 6. Tampilan pengingat di UI

- `/dashboard` — seksi **Pengingat** (maks. 5 notifikasi dalam aplikasi terbaru
  milik mahasiswa login dengan `dibuat_pada <= now`), tiap kartu memuat badge
  jenis H-3/H-1, judul tugas, mata kuliah, tenggat, dan waktu dibuat, serta tautan
  ke detail tugas dan ke `/dashboard/profil`.
- `/dashboard/tugas/[idPenugasan]` — seksi "Pengingat & integrasi Telegram"
  menampilkan riwayat pengingat H-3/H-1 beserta status tiap kanal:
  Dalam aplikasi (`Terkirim` + waktu proses) dan Telegram (`Terkirim`,
  `Menunggu dikirim`, `Gagal` + `Percobaan n/3` + galat tersanitasi, `Dilewati` +
  alasan, atau `Tidak diantrikan` bila akun belum tertaut saat pengingat dibuat).
- `/dashboard/profil` — identitas mahasiswa, status tautan Telegram, tombol
  **Buat kode tautan**, kotak kode sekali pakai, tombol deep link, dan
  **Putuskan tautan**.

## 7. Yang tidak berubah

- Autentikasi Tahap 3 (cookie `remindu_sesi`, `SESSION_SECRET`, tabel
  `mahasiswa`) tidak bergantung pada notifikasi.
- 6 tabel asli, 4 tabel Tahap 2, dan `remindu.pengingat` tetap utuh; data uji
  `T-01..T-03` / `P-xx` tetap tersembunyi dari UI dan kandidat notifikasi.
- Perubahan struktur database berikutnya tetap harus berupa file migrasi SQL
  aditif baru yang ditunjukkan lebih dulu untuk disetujui.
