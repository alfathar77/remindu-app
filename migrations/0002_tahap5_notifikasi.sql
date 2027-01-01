-- ============================================================================
-- RemindU — Migrasi 0002 — Tahap 5: notifikasi H-3/H-1 & tautan Telegram (ADITIF)
--
-- Prinsip:
--  * Hanya MENAMBAH tabel/indeks baru di schema remindu.
--  * Tidak ada DROP/TRUNCATE/DELETE/UPDATE terhadap tabel yang sudah ada,
--    termasuk 6 tabel asli, 4 tabel Tahap 2, dan remindu.pengingat.
--  * remindu.pengingat tetap menjadi riwayat simulasi lama dan tidak dipakai
--    oleh fitur notifikasi Tahap 5.
--  * Dijalankan dalam SATU transaksi oleh `npm run db:migrasi`.
-- ============================================================================

-- 1) Satu baris per pengingat per penugasan (kunci anti-duplikat cron).
CREATE TABLE remindu.notifikasi (
  id_notifikasi text PRIMARY KEY,
  id_penugasan  text NOT NULL REFERENCES remindu.penugasan (id_penugasan),
  jenis         text NOT NULL,
  dibuat_pada   timestamptz NOT NULL,
  CONSTRAINT notifikasi_jenis_check CHECK (jenis IN ('H3', 'H1')),
  CONSTRAINT notifikasi_id_penugasan_jenis_key UNIQUE (id_penugasan, jenis)
);

-- 2) Outbox pengiriman per kanal (dalam_aplikasi, telegram).
--    - bisa_diulang: apakah baris gagal boleh dicoba lagi (batas 3 percobaan).
--    - status 'mengirim': klaim sementara (lease) agar cron ganda tidak
--      mengirim pesan Telegram yang sama dua kali.
CREATE TABLE remindu.notifikasi_kanal (
  id             text PRIMARY KEY,
  id_notifikasi  text NOT NULL REFERENCES remindu.notifikasi (id_notifikasi),
  kanal          text NOT NULL,
  status         text NOT NULL,
  percobaan      integer NOT NULL DEFAULT 0,
  bisa_diulang   boolean NOT NULL DEFAULT true,
  waktu_kirim    timestamptz,
  id_pesan_kanal text,
  galat          text,
  CONSTRAINT notifikasi_kanal_kanal_check
    CHECK (kanal IN ('dalam_aplikasi', 'telegram')),
  CONSTRAINT notifikasi_kanal_status_check
    CHECK (status IN ('menunggu', 'mengirim', 'terkirim', 'gagal', 'dilewati')),
  CONSTRAINT notifikasi_kanal_percobaan_check CHECK (percobaan >= 0),
  CONSTRAINT notifikasi_kanal_id_notifikasi_kanal_key
    UNIQUE (id_notifikasi, kanal)
);
CREATE INDEX notifikasi_kanal_kanal_status_idx
  ON remindu.notifikasi_kanal (kanal, status);

-- 3) Tautan akun mahasiswa ke chat Telegram (terpisah dari tabel mahasiswa).
CREATE TABLE remindu.telegram_mahasiswa (
  id_mahasiswa  text PRIMARY KEY REFERENCES remindu.mahasiswa (id_mahasiswa),
  chat_id       text NOT NULL,
  nama_pengguna text,
  aktif         boolean NOT NULL DEFAULT true,
  tertaut_pada  timestamptz NOT NULL,
  CONSTRAINT telegram_mahasiswa_chat_id_key UNIQUE (chat_id)
);

-- 4) Kode tautan Telegram sekali pakai berbatas waktu (/start <kode>).
--    Disimpan di tabel agar andal di serverless (bukan hanya di memori).
CREATE TABLE remindu.telegram_kode_tautan (
  kode             text PRIMARY KEY,
  id_mahasiswa     text NOT NULL REFERENCES remindu.mahasiswa (id_mahasiswa),
  dibuat_pada      timestamptz NOT NULL,
  kedaluwarsa_pada timestamptz NOT NULL,
  dipakai_pada     timestamptz,
  CONSTRAINT telegram_kode_tautan_kedaluwarsa_check
    CHECK (kedaluwarsa_pada > dibuat_pada)
);
CREATE INDEX telegram_kode_tautan_id_mahasiswa_idx
  ON remindu.telegram_kode_tautan (id_mahasiswa);
