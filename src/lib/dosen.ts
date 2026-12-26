import "server-only";

import { and, asc, desc, eq, sql } from "drizzle-orm";

import { getDb } from "@/db";
import {
  dosenKelas,
  kelas,
  mataKuliah,
  tugas,
  tugasDetail,
  tugasDosen,
} from "@/db/schema";
import { normalisasiJudul } from "@/lib/validasi-tugas-baru";

/**
 * Data Access Layer ruang dosen (server-only).
 *
 * - Semua query baca dibatasi pada kelas yang diampu dosen (`dosen_kelas`).
 * - Penerbitan tugas baru memakai SATU pernyataan SQL (CTE data-modifying)
 *   sehingga tugas, detail, 21 penugasan + pemetaan mahasiswa kelas, dan
 *   catatan `tugas_dosen` tercatat atomik. Tugas baru memakai awalan "B"
 *   supaya tidak mengubah data asli Tahap 2 (T.../A...).
 */

export type KelasDiampu = {
  idKelas: string;
  bidang: string;
  kelas: string;
};

export type MkKelasDiampu = {
  idMk: string;
  idKelas: string;
  kodeMk: string;
  namaMk: string;
  sks: number;
};

export type TugasDosenRingkas = {
  idTugas: string;
  judul: string;
  jenis: string;
  idKelas: string;
  kelas: string;
  bidang: string;
  kodeMk: string;
  namaMk: string;
  waktuTerbit: Date;
  tenggat: Date;
  estimasiJam: number;
  jumlahMahasiswa: number;
  jumlahTerkumpul: number;
};

/** Kelas yang diampu dosen (urut bidang lalu nama kelas). */
export async function ambilKelasDiampu(idDosen: string): Promise<KelasDiampu[]> {
  return getDb()
    .select({
      idKelas: kelas.idKelas,
      bidang: kelas.bidang,
      kelas: kelas.kelas,
    })
    .from(dosenKelas)
    .innerJoin(kelas, eq(kelas.idKelas, dosenKelas.idKelas))
    .where(eq(dosenKelas.idDosen, idDosen))
    .orderBy(asc(kelas.bidang), asc(kelas.kelas));
}

/** Seluruh mata kuliah pada kelas-kelas yang diampu dosen. */
export async function ambilMataKuliahKelasDiampu(
  idDosen: string,
): Promise<MkKelasDiampu[]> {
  return getDb()
    .select({
      idMk: mataKuliah.idMk,
      idKelas: mataKuliah.idKelas,
      kodeMk: mataKuliah.kodeMk,
      namaMk: mataKuliah.namaMk,
      sks: mataKuliah.sks,
    })
    .from(mataKuliah)
    .innerJoin(
      dosenKelas,
      and(
        eq(dosenKelas.idKelas, mataKuliah.idKelas),
        eq(dosenKelas.idDosen, idDosen),
      ),
    )
    .orderBy(asc(mataKuliah.kodeMk), asc(mataKuliah.idKelas));
}

/** Tugas yang diterbitkan dosen tsb beserta jumlah mahasiswa & yang sudah kumpul as-of now. */
export async function ambilTugasDosen(
  idDosen: string,
  now: Date,
): Promise<TugasDosenRingkas[]> {
  const db = getDb();
  const baris = await db
    .select({
      idTugas: tugas.idTugas,
      judul: tugasDetail.judul,
      jenis: tugas.jenis,
      idKelas: tugas.idKelas,
      kelas: kelas.kelas,
      bidang: kelas.bidang,
      kodeMk: mataKuliah.kodeMk,
      namaMk: mataKuliah.namaMk,
      waktuTerbit: tugas.waktuTerbit,
      tenggat: tugas.tenggat,
      estimasiJam: tugas.estimasiJam,
      jumlahMahasiswa: sql<number>`(
        select count(*)::int
        from remindu.penugasan_mahasiswa pm
        where pm.id_tugas = ${tugas.idTugas}
      )`,
      jumlahTerkumpul: sql<number>`(
        select count(*)::int
        from remindu.penugasan_mahasiswa pm
        where pm.id_tugas = ${tugas.idTugas}
          and exists (
            select 1
            from remindu.pengumpulan p
            where p.id_penugasan = pm.id_penugasan
              and p.hasil = 'Berhasil'
              and p.waktu_unggah <= ${now}
          )
      )`,
    })
    .from(tugasDosen)
    .innerJoin(tugas, eq(tugas.idTugas, tugasDosen.idTugas))
    .innerJoin(kelas, eq(kelas.idKelas, tugas.idKelas))
    .innerJoin(tugasDetail, eq(tugasDetail.idTugas, tugas.idTugas))
    .innerJoin(mataKuliah, eq(mataKuliah.idMk, tugasDetail.idMk))
    .where(eq(tugasDosen.idDosen, idDosen))
    .orderBy(desc(tugasDosen.dibuatPada), desc(tugas.idTugas));

  return baris.map((item) => ({
    ...item,
    estimasiJam: Number(item.estimasiJam),
    jumlahMahasiswa: Number(item.jumlahMahasiswa),
    jumlahTerkumpul: Number(item.jumlahTerkumpul),
  }));
}

export type InputTugasBaru = {
  idDosen: string;
  idKelas: string;
  idMk: string;
  jenis: string;
  judul: string;
  tenggat: Date;
  estimasiJam: number;
  now: Date;
};

export type HasilTerbitTugas =
  | { ok: true; idTugas: string; jumlahMahasiswa: number }
  | { ok: false; pesan: string };

const PESAN_ALASAN: Record<string, string> = {
  "kelas-tidak-diampu": "Kelas yang dipilih tidak termasuk kelas yang Anda ampu.",
  "mk-tidak-sesuai": "Mata kuliah tidak termasuk kelas yang dipilih.",
  "kelas-kosong": "Kelas tujuan belum memiliki mahasiswa.",
  "judul-kembar":
    "Judul tugas sudah dipakai di kelas ini. Gunakan judul lain.",
  "tenggat-lewat": "Tenggat harus setelah waktu sekarang.",
  "estimasi-tidak-valid": "Estimasi pengerjaan harus antara 1 dan 24 jam.",
};

type BarisTerbit = {
  alasan: string | null;
  id_tugas: string | null;
  jumlah_penugasan: number | string | null;
};

/**
 * Terbitkan tugas baru ke satu kelas yang diampu dosen. Atomik dalam satu
 * pernyataan SQL: membuat `tugas` (id Bxxxx), `tugas_detail`, 21 `penugasan`
 * (Bxxxx-01..21) + `penugasan_mahasiswa`, dan `tugas_dosen`. Semua penjagaan
 * (kelas diampu, MK sekelas, judul unik per kelas case-insensitive, tenggat di
 * masa depan, kelas punya mahasiswa) diperiksa di dalam pernyataan yang sama.
 */
export async function terbitkanTugasBaru(
  input: InputTugasBaru,
): Promise<HasilTerbitTugas> {
  const judul = normalisasiJudul(input.judul);

  const hasil = await getDb().execute<BarisTerbit>(sql`
    WITH input AS (
      SELECT
        ${input.idDosen}::text AS id_dosen,
        ${input.idKelas}::text AS id_kelas,
        ${input.idMk}::text AS id_mk,
        ${input.jenis}::text AS jenis,
        ${judul}::text AS judul,
        ${input.tenggat}::timestamptz AS tenggat,
        ${input.estimasiJam}::numeric AS estimasi_jam,
        ${input.now}::timestamptz AS waktu
    ),
    alasan AS (
      SELECT
        i.*,
        CASE
          WHEN NOT EXISTS (
            SELECT 1 FROM remindu.dosen_kelas dk
            WHERE dk.id_dosen = i.id_dosen AND dk.id_kelas = i.id_kelas
          ) THEN 'kelas-tidak-diampu'
          WHEN NOT EXISTS (
            SELECT 1 FROM remindu.mata_kuliah mk
            WHERE mk.id_mk = i.id_mk AND mk.id_kelas = i.id_kelas
          ) THEN 'mk-tidak-sesuai'
          WHEN NOT EXISTS (
            SELECT 1 FROM remindu.mahasiswa m WHERE m.id_kelas = i.id_kelas
          ) THEN 'kelas-kosong'
          WHEN EXISTS (
            SELECT 1
            FROM remindu.tugas t
            INNER JOIN remindu.tugas_detail td ON td.id_tugas = t.id_tugas
            WHERE t.id_kelas = i.id_kelas
              AND lower(btrim(td.judul)) = lower(btrim(i.judul))
          ) THEN 'judul-kembar'
          WHEN i.tenggat <= i.waktu THEN 'tenggat-lewat'
          WHEN i.estimasi_jam <= 0 THEN 'estimasi-tidak-valid'
          ELSE NULL
        END AS alasan
      FROM input i
    ),
    siap AS (
      SELECT * FROM alasan WHERE alasan IS NULL
    ),
    nomor AS (
      SELECT 'B' || lpad(nextval('remindu.nomor_tugas_baru')::text, 4, '0') AS id_tugas
      FROM siap
    ),
    daftar AS (
      SELECT s.*, n.id_tugas
      FROM siap s
      CROSS JOIN nomor n
    ),
    tugas_baru AS (
      INSERT INTO remindu.tugas
        (id_tugas, id_kelas, jenis, waktu_terbit, tenggat, estimasi_jam)
      SELECT id_tugas, id_kelas, jenis, waktu, tenggat, estimasi_jam
      FROM daftar
      RETURNING id_tugas
    ),
    detail_baru AS (
      INSERT INTO remindu.tugas_detail (id_tugas, id_mk, judul)
      SELECT id_tugas, id_mk, judul
      FROM daftar
      RETURNING id_tugas
    ),
    anggota AS (
      SELECT
        d.id_tugas,
        m.id_mahasiswa,
        d.id_tugas || '-' || lpad(
          row_number() OVER (PARTITION BY d.id_tugas ORDER BY m.id_mahasiswa)::text,
          2,
          '0'
        ) AS id_penugasan
      FROM daftar d
      INNER JOIN remindu.mahasiswa m ON m.id_kelas = d.id_kelas
    ),
    penugasan_baru AS (
      INSERT INTO remindu.penugasan (id_penugasan, id_tugas, tugas_lain)
      SELECT id_penugasan, id_tugas, NULL
      FROM anggota
      RETURNING id_penugasan, id_tugas
    ),
    peta_baru AS (
      INSERT INTO remindu.penugasan_mahasiswa (id_penugasan, id_mahasiswa, id_tugas)
      SELECT a.id_penugasan, a.id_mahasiswa, a.id_tugas
      FROM anggota a
      INNER JOIN penugasan_baru pb
        ON pb.id_penugasan = a.id_penugasan AND pb.id_tugas = a.id_tugas
      RETURNING id_penugasan
    ),
    catatan AS (
      INSERT INTO remindu.tugas_dosen (id_tugas, id_dosen, dibuat_pada)
      SELECT id_tugas, id_dosen, waktu
      FROM daftar
      RETURNING id_tugas
    )
    SELECT
      (SELECT alasan FROM alasan) AS alasan,
      (SELECT id_tugas FROM daftar) AS id_tugas,
      (SELECT count(*)::int FROM anggota) AS jumlah_penugasan
  `);

  const baris = hasil.rows[0];
  if (!baris?.id_tugas) {
    return {
      ok: false,
      pesan:
        PESAN_ALASAN[baris?.alasan ?? ""] ??
        "Tugas gagal diterbitkan. Periksa kembali isian Anda.",
    };
  }

  return {
    ok: true,
    idTugas: baris.id_tugas,
    jumlahMahasiswa: Number(baris.jumlah_penugasan ?? 0),
  };
}
