-- ============================================================================
-- RemindU — Migrasi 0003 — Tahap 6: peran dosen, penerbitan tugas, berkas unggahan
-- (ADITIF)
--
-- Prinsip:
--  * Hanya MENAMBAH tabel, indeks, dan sequence baru di schema remindu.
--  * Tidak ada DROP/TRUNCATE/DELETE/UPDATE terhadap tabel/objek yang sudah ada.
--  * Dijalankan dalam SATU transaksi oleh `npm run db:migrasi`.
--  * Akun dosen demo diisi terpisah oleh `npm run db:seed-dosen` (idempoten).
-- ============================================================================

-- 1) Akun dosen demo (role dosen; tabel mahasiswa tidak diubah).
CREATE TABLE remindu.dosen (
  id_dosen        text PRIMARY KEY,
  nama            text NOT NULL,
  email           text NOT NULL,
  kata_sandi_hash text NOT NULL,
  CONSTRAINT dosen_email_key UNIQUE (email)
);

-- 2) Kelas yang diampu dosen (dasar otorisasi penerbitan tugas).
CREATE TABLE remindu.dosen_kelas (
  id_dosen text NOT NULL REFERENCES remindu.dosen (id_dosen),
  id_kelas text NOT NULL REFERENCES remindu.kelas (id_kelas),
  PRIMARY KEY (id_dosen, id_kelas)
);

-- 3) Catatan tugas yang diterbitkan lewat ruang dosen.
CREATE TABLE remindu.tugas_dosen (
  id_tugas    text PRIMARY KEY REFERENCES remindu.tugas (id_tugas),
  id_dosen    text NOT NULL REFERENCES remindu.dosen (id_dosen),
  dibuat_pada timestamptz NOT NULL
);
CREATE INDEX tugas_dosen_id_dosen_idx ON remindu.tugas_dosen (id_dosen, dibuat_pada DESC);

-- 4) Nomor urut tugas baru: id_tugas = 'B' || lpad(n, 4, '0') -> B0001, B0002, ...
CREATE SEQUENCE remindu.nomor_tugas_baru START WITH 1 INCREMENT BY 1;

-- 5) Nomor urut unggahan baru: id_unggah = 'UB' || lpad(n, 6, '0') -> UB000001, ...
CREATE SEQUENCE remindu.nomor_unggah_baru START WITH 1 INCREMENT BY 1;

-- 6) Berkas pengumpulan mahasiswa (1:1 dengan remindu.pengumpulan).
--    isi_base64 tidak pernah dikirim ke UI; maks. 2 MiB (2.097.152 byte).
CREATE TABLE remindu.pengumpulan_berkas (
  id_unggah   text PRIMARY KEY REFERENCES remindu.pengumpulan (id_unggah),
  nama_berkas text NOT NULL,
  tipe_berkas text NOT NULL,
  ukuran_byte integer NOT NULL,
  isi_base64  text NOT NULL,
  CONSTRAINT pengumpulan_berkas_ukuran_check
    CHECK (ukuran_byte > 0 AND ukuran_byte <= 2097152),
  CONSTRAINT pengumpulan_berkas_nama_check
    CHECK (length(btrim(nama_berkas)) > 0)
);
