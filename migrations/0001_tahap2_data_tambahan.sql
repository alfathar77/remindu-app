-- ============================================================================
-- RemindU — Migrasi 0001 — Tahap 2: data tambahan (ADITIF)
--
-- Prinsip:
--  * Hanya MENAMBAH objek baru. Tidak ada DROP, TRUNCATE, DELETE, atau UPDATE
--    terhadap 6 tabel asli (kelas, tugas, penugasan, pengingat, pengumpulan, masukan).
--  * Dijalankan dalam SATU transaksi oleh `npm run db:migrasi`.
--  * Data dummy (mahasiswa, judul tugas, mata kuliah) diisi terpisah oleh
--    `npm run db:seed` (idempoten, aman diulang).
-- ============================================================================

-- 1) Mata kuliah dummy per kelas (4 bidang studi x 4 kelas x 4 mata kuliah = 48 baris)
CREATE TABLE remindu.mata_kuliah (
  id_mk    text PRIMARY KEY,
  id_kelas text NOT NULL REFERENCES remindu.kelas (id_kelas),
  kode_mk  text NOT NULL,
  nama_mk  text NOT NULL,
  sks      smallint NOT NULL CHECK (sks BETWEEN 1 AND 6),
  CONSTRAINT mata_kuliah_id_kelas_kode_mk_key UNIQUE (id_kelas, kode_mk)
);

-- 2) Akun mahasiswa dummy per kelas (12 kelas x 21 mahasiswa = 252 baris).
--    Sandi disimpan sebagai hash bcrypt di kata_sandi_hash (bukan teks biasa).
CREATE TABLE remindu.mahasiswa (
  id_mahasiswa    text PRIMARY KEY,
  id_kelas        text NOT NULL REFERENCES remindu.kelas (id_kelas),
  nama            text NOT NULL,
  email           text NOT NULL,
  kata_sandi_hash text NOT NULL,
  CONSTRAINT mahasiswa_email_key UNIQUE (email)
);
CREATE INDEX mahasiswa_id_kelas_idx ON remindu.mahasiswa (id_kelas);

-- 3) Judul + mata kuliah untuk setiap tugas (233 baris; termasuk tugas uji
--    T-01..T-03, tetapi tugas uji tetap disembunyikan dari UI).
--    Tabel terpisah supaya tabel `tugas` asli tidak diubah sama sekali.
CREATE TABLE remindu.tugas_detail (
  id_tugas text PRIMARY KEY REFERENCES remindu.tugas (id_tugas),
  id_mk    text NOT NULL REFERENCES remindu.mata_kuliah (id_mk),
  judul    text NOT NULL
);
CREATE INDEX tugas_detail_id_mk_idx ON remindu.tugas_detail (id_mk);

-- 4) Relasi penugasan -> mahasiswa (4.830 baris; penugasan uji P-xx TIDAK dipetakan).
--    - UNIQUE (id_penugasan, id_tugas) pada `penugasan` hanya dibutuhkan sebagai
--      target foreign key komposit di bawah. id_penugasan sudah PK, jadi constraint
--      ini tidak membatasi data apa pun dan tidak mengubah isi tabel.
--    - Foreign key komposit (id_penugasan, id_tugas) menjaga id_tugas pada tabel
--      relasi selalu sama dengan penugasan.id_tugas.
--    - UNIQUE (id_mahasiswa, id_tugas) menjamin aturan: satu mahasiswa tidak boleh
--      mendapat tugas yang sama dua kali.
ALTER TABLE remindu.penugasan
  ADD CONSTRAINT penugasan_id_penugasan_id_tugas_key UNIQUE (id_penugasan, id_tugas);

CREATE TABLE remindu.penugasan_mahasiswa (
  id_penugasan text PRIMARY KEY REFERENCES remindu.penugasan (id_penugasan),
  id_mahasiswa text NOT NULL REFERENCES remindu.mahasiswa (id_mahasiswa),
  id_tugas     text NOT NULL,
  CONSTRAINT penugasan_mahasiswa_id_mahasiswa_id_tugas_key UNIQUE (id_mahasiswa, id_tugas),
  CONSTRAINT penugasan_mahasiswa_penugasan_fk
    FOREIGN KEY (id_penugasan, id_tugas)
    REFERENCES remindu.penugasan (id_penugasan, id_tugas)
);
CREATE INDEX penugasan_mahasiswa_id_tugas_idx ON remindu.penugasan_mahasiswa (id_tugas);
