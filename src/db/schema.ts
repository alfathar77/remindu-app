import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  numeric,
  pgSchema,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";

/**
 * Skema Drizzle untuk database yang SUDAH ADA (schema `remindu`).
 *
 * Aturan:
 * - Definisi di sini hanya untuk query dan tipe. Jangan jalankan `drizzle-kit push`
 *   atau `generate` terhadap database ini.
 * - Semua perubahan struktur dilakukan lewat file migrasi SQL baru di folder
 *   `migrations/` yang bersifat tambahan (aditif) dan ditinjau dulu sebelum dijalankan.
 */
export const remindu = pgSchema("remindu");

const timestamptz = (name: string) =>
  timestamp(name, { withTimezone: true, mode: "date" });

// ---------------------------------------------------------------------------
// 6 tabel asli (Tahap 1)
// ---------------------------------------------------------------------------

export const kelas = remindu.table("kelas", {
  idKelas: text("id_kelas").primaryKey(),
  bidang: text("bidang").notNull(),
  kelas: text("kelas").notNull(),
});

export const tugas = remindu.table(
  "tugas",
  {
    idTugas: text("id_tugas").primaryKey(),
    idKelas: text("id_kelas")
      .notNull()
      .references(() => kelas.idKelas),
    jenis: text("jenis").notNull(),
    waktuTerbit: timestamptz("waktu_terbit").notNull(),
    tenggat: timestamptz("tenggat").notNull(),
    /** numeric > 0; nilai data saat ini bilangan bulat kecil (2–8 jam). */
    estimasiJam: numeric("estimasi_jam", { mode: "number" }).notNull(),
  },
  (t) => [
    index("tugas_id_kelas_idx").on(t.idKelas),
    index("tugas_tenggat_idx").on(t.tenggat),
    check("tugas_estimasi_jam_check", sql`${t.estimasiJam} > 0`),
    check("tugas_tenggat_check", sql`${t.tenggat} > ${t.waktuTerbit}`),
  ],
);

export const penugasan = remindu.table(
  "penugasan",
  {
    idPenugasan: text("id_penugasan").primaryKey(),
    idTugas: text("id_tugas")
      .notNull()
      .references(() => tugas.idTugas),
    tugasLain: integer("tugas_lain"),
  },
  (t) => [
    index("penugasan_id_tugas_idx").on(t.idTugas),
    // Ditambahkan di migrasi 0001 sebagai target FK komposit penugasan_mahasiswa.
    unique("penugasan_id_penugasan_id_tugas_key").on(t.idPenugasan, t.idTugas),
    check("penugasan_tugas_lain_check", sql`${t.tugasLain} >= 0`),
  ],
);

export const pengingat = remindu.table(
  "pengingat",
  {
    idKirim: text("id_kirim").primaryKey(),
    idPenugasan: text("id_penugasan")
      .notNull()
      .references(() => penugasan.idPenugasan),
    percobaan: integer("percobaan").notNull(),
    waktuKirim: timestamptz("waktu_kirim").notNull(),
    hasil: text("hasil").notNull(),
  },
  (t) => [
    unique("pengingat_id_penugasan_percobaan_unique").on(
      t.idPenugasan,
      t.percobaan,
    ),
    check("pengingat_hasil_check", sql`${t.hasil} in ('Terkirim', 'Gagal')`),
  ],
);

export const pengumpulan = remindu.table(
  "pengumpulan",
  {
    idUnggah: text("id_unggah").primaryKey(),
    idPenugasan: text("id_penugasan")
      .notNull()
      .references(() => penugasan.idPenugasan),
    waktuUnggah: timestamptz("waktu_unggah").notNull(),
    hasil: text("hasil").notNull(),
  },
  (t) => [
    index("pengumpulan_id_penugasan_idx").on(t.idPenugasan),
    check(
      "pengumpulan_hasil_check",
      sql`${t.hasil} in ('Berhasil', 'Gagal')`,
    ),
  ],
);

export const masukan = remindu.table(
  "masukan",
  {
    idMasukan: text("id_masukan").primaryKey(),
    idPenugasan: text("id_penugasan")
      .notNull()
      .unique()
      .references(() => penugasan.idPenugasan),
    bintang: integer("bintang").notNull(),
    komentar: text("komentar"),
  },
  (t) => [
    check("masukan_bintang_check", sql`${t.bintang} between 1 and 5`),
  ],
);

// ---------------------------------------------------------------------------
// Tabel tambahan Tahap 2 (migrasi 0001) — data dummy
// ---------------------------------------------------------------------------

export const mataKuliah = remindu.table(
  "mata_kuliah",
  {
    idMk: text("id_mk").primaryKey(),
    idKelas: text("id_kelas")
      .notNull()
      .references(() => kelas.idKelas),
    kodeMk: text("kode_mk").notNull(),
    namaMk: text("nama_mk").notNull(),
    sks: smallint("sks").notNull(),
  },
  (t) => [
    unique("mata_kuliah_id_kelas_kode_mk_key").on(t.idKelas, t.kodeMk),
    check("mata_kuliah_sks_check", sql`${t.sks} between 1 and 6`),
  ],
);

export const mahasiswa = remindu.table(
  "mahasiswa",
  {
    idMahasiswa: text("id_mahasiswa").primaryKey(),
    idKelas: text("id_kelas")
      .notNull()
      .references(() => kelas.idKelas),
    nama: text("nama").notNull(),
    email: text("email").notNull(),
    kataSandiHash: text("kata_sandi_hash").notNull(),
  },
  (t) => [
    unique("mahasiswa_email_key").on(t.email),
    index("mahasiswa_id_kelas_idx").on(t.idKelas),
  ],
);

export const tugasDetail = remindu.table(
  "tugas_detail",
  {
    idTugas: text("id_tugas")
      .primaryKey()
      .references(() => tugas.idTugas),
    idMk: text("id_mk")
      .notNull()
      .references(() => mataKuliah.idMk),
    judul: text("judul").notNull(),
  },
  (t) => [index("tugas_detail_id_mk_idx").on(t.idMk)],
);

export const penugasanMahasiswa = remindu.table(
  "penugasan_mahasiswa",
  {
    idPenugasan: text("id_penugasan")
      .primaryKey()
      .references(() => penugasan.idPenugasan),
    idMahasiswa: text("id_mahasiswa")
      .notNull()
      .references(() => mahasiswa.idMahasiswa),
    idTugas: text("id_tugas").notNull(),
  },
  (t) => [
    unique("penugasan_mahasiswa_id_mahasiswa_id_tugas_key").on(
      t.idMahasiswa,
      t.idTugas,
    ),
    index("penugasan_mahasiswa_id_tugas_idx").on(t.idTugas),
    foreignKey({
      columns: [t.idPenugasan, t.idTugas],
      foreignColumns: [penugasan.idPenugasan, penugasan.idTugas],
      name: "penugasan_mahasiswa_penugasan_fk",
    }),
  ],
);

// ---------------------------------------------------------------------------
// Tabel tambahan Tahap 5 (migrasi 0002) — notifikasi & tautan Telegram
// ---------------------------------------------------------------------------

export const notifikasi = remindu.table(
  "notifikasi",
  {
    idNotifikasi: text("id_notifikasi").primaryKey(),
    idPenugasan: text("id_penugasan")
      .notNull()
      .references(() => penugasan.idPenugasan),
    jenis: text("jenis").notNull(),
    dibuatPada: timestamptz("dibuat_pada").notNull(),
  },
  (t) => [
    unique("notifikasi_id_penugasan_jenis_key").on(t.idPenugasan, t.jenis),
    check("notifikasi_jenis_check", sql`${t.jenis} in ('H3', 'H1')`),
  ],
);

export const notifikasiKanal = remindu.table(
  "notifikasi_kanal",
  {
    id: text("id").primaryKey(),
    idNotifikasi: text("id_notifikasi")
      .notNull()
      .references(() => notifikasi.idNotifikasi),
    kanal: text("kanal").notNull(),
    status: text("status").notNull(),
    percobaan: integer("percobaan").notNull().default(0),
    bisaDiulang: boolean("bisa_diulang").notNull().default(true),
    waktuKirim: timestamptz("waktu_kirim"),
    idPesanKanal: text("id_pesan_kanal"),
    galat: text("galat"),
  },
  (t) => [
    unique("notifikasi_kanal_id_notifikasi_kanal_key").on(
      t.idNotifikasi,
      t.kanal,
    ),
    index("notifikasi_kanal_kanal_status_idx").on(t.kanal, t.status),
    check(
      "notifikasi_kanal_kanal_check",
      sql`${t.kanal} in ('dalam_aplikasi', 'telegram')`,
    ),
    check(
      "notifikasi_kanal_status_check",
      sql`${t.status} in ('menunggu', 'mengirim', 'terkirim', 'gagal', 'dilewati')`,
    ),
    check("notifikasi_kanal_percobaan_check", sql`${t.percobaan} >= 0`),
  ],
);

export const telegramMahasiswa = remindu.table(
  "telegram_mahasiswa",
  {
    idMahasiswa: text("id_mahasiswa")
      .primaryKey()
      .references(() => mahasiswa.idMahasiswa),
    chatId: text("chat_id").notNull(),
    namaPengguna: text("nama_pengguna"),
    aktif: boolean("aktif").notNull().default(true),
    tertautPada: timestamptz("tertaut_pada").notNull(),
  },
  (t) => [unique("telegram_mahasiswa_chat_id_key").on(t.chatId)],
);

export const telegramKodeTautan = remindu.table(
  "telegram_kode_tautan",
  {
    kode: text("kode").primaryKey(),
    idMahasiswa: text("id_mahasiswa")
      .notNull()
      .references(() => mahasiswa.idMahasiswa),
    dibuatPada: timestamptz("dibuat_pada").notNull(),
    kedaluwarsaPada: timestamptz("kedaluwarsa_pada").notNull(),
    dipakaiPada: timestamptz("dipakai_pada"),
  },
  (t) => [
    index("telegram_kode_tautan_id_mahasiswa_idx").on(t.idMahasiswa),
    check(
      "telegram_kode_tautan_kedaluwarsa_check",
      sql`${t.kedaluwarsaPada} > ${t.dibuatPada}`,
    ),
  ],
);

// ---------------------------------------------------------------------------
// Tabel tambahan Tahap 6 (migrasi 0003) — peran dosen & berkas unggahan
// ---------------------------------------------------------------------------

export const dosen = remindu.table(
  "dosen",
  {
    idDosen: text("id_dosen").primaryKey(),
    nama: text("nama").notNull(),
    email: text("email").notNull(),
    kataSandiHash: text("kata_sandi_hash").notNull(),
  },
  (t) => [unique("dosen_email_key").on(t.email)],
);

export const dosenKelas = remindu.table(
  "dosen_kelas",
  {
    idDosen: text("id_dosen")
      .notNull()
      .references(() => dosen.idDosen),
    idKelas: text("id_kelas")
      .notNull()
      .references(() => kelas.idKelas),
  },
  (t) => [primaryKey({ columns: [t.idDosen, t.idKelas] })],
);

export const tugasDosen = remindu.table(
  "tugas_dosen",
  {
    idTugas: text("id_tugas")
      .primaryKey()
      .references(() => tugas.idTugas),
    idDosen: text("id_dosen")
      .notNull()
      .references(() => dosen.idDosen),
    dibuatPada: timestamptz("dibuat_pada").notNull(),
  },
  (t) => [index("tugas_dosen_id_dosen_idx").on(t.idDosen, t.dibuatPada)],
);

export const pengumpulanBerkas = remindu.table(
  "pengumpulan_berkas",
  {
    idUnggah: text("id_unggah")
      .primaryKey()
      .references(() => pengumpulan.idUnggah),
    namaBerkas: text("nama_berkas").notNull(),
    tipeBerkas: text("tipe_berkas").notNull(),
    ukuranByte: integer("ukuran_byte").notNull(),
    isiBase64: text("isi_base64").notNull(),
  },
  (t) => [
    check(
      "pengumpulan_berkas_ukuran_check",
      sql`${t.ukuranByte} > 0 and ${t.ukuranByte} <= 2097152`,
    ),
    check(
      "pengumpulan_berkas_nama_check",
      sql`length(btrim(${t.namaBerkas})) > 0`,
    ),
  ],
);

// ---------------------------------------------------------------------------
// Tipe baris (select) & insert
// ---------------------------------------------------------------------------

export type Kelas = typeof kelas.$inferSelect;
export type Tugas = typeof tugas.$inferSelect;
export type Penugasan = typeof penugasan.$inferSelect;
export type Pengingat = typeof pengingat.$inferSelect;
export type Pengumpulan = typeof pengumpulan.$inferSelect;
export type Masukan = typeof masukan.$inferSelect;
export type MataKuliah = typeof mataKuliah.$inferSelect;
export type Mahasiswa = typeof mahasiswa.$inferSelect;
export type TugasDetail = typeof tugasDetail.$inferSelect;
export type PenugasanMahasiswa = typeof penugasanMahasiswa.$inferSelect;
export type Notifikasi = typeof notifikasi.$inferSelect;
export type NotifikasiKanal = typeof notifikasiKanal.$inferSelect;
export type TelegramMahasiswa = typeof telegramMahasiswa.$inferSelect;
export type TelegramKodeTautan = typeof telegramKodeTautan.$inferSelect;
export type Dosen = typeof dosen.$inferSelect;
export type DosenKelas = typeof dosenKelas.$inferSelect;
export type TugasDosen = typeof tugasDosen.$inferSelect;
export type PengumpulanBerkas = typeof pengumpulanBerkas.$inferSelect;
