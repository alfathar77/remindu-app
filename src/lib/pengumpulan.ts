import "server-only";

import { neon } from "@neondatabase/serverless";
import { inArray } from "drizzle-orm";

import { getDb } from "@/db";
import { pengumpulanBerkas } from "@/db/schema";

/**
 * Data Access Layer pengumpulan tugas (server-only).
 *
 * - Berkas disimpan di `remindu.pengumpulan_berkas` (base64); kolom `isi_base64`
 *   TIDAK pernah dibaca untuk UI — hanya metadata nama/tipe/ukuran.
 * - `simpanPengumpulan` mencatat satu pengumpulan `Berhasil` + berkasnya secara
 *   atomik. Kunci advisory per penugasan mencegah dua permintaan bersamaan
 *   sama-sama lolos pemeriksaan "belum ada Berhasil".
 */

export type BerkasPengumpulanPublik = {
  namaBerkas: string;
  tipeBerkas: string;
  ukuranByte: number;
};

/** Metadata berkas (tanpa isi) untuk sekumpulan id_unggah. */
export async function ambilBerkasPengumpulan(
  idUnggah: readonly string[],
): Promise<Map<string, BerkasPengumpulanPublik>> {
  const peta = new Map<string, BerkasPengumpulanPublik>();
  if (idUnggah.length === 0) return peta;

  const baris = await getDb()
    .select({
      idUnggah: pengumpulanBerkas.idUnggah,
      namaBerkas: pengumpulanBerkas.namaBerkas,
      tipeBerkas: pengumpulanBerkas.tipeBerkas,
      ukuranByte: pengumpulanBerkas.ukuranByte,
    })
    .from(pengumpulanBerkas)
    .where(inArray(pengumpulanBerkas.idUnggah, [...idUnggah]));

  for (const item of baris) {
    peta.set(item.idUnggah, {
      namaBerkas: item.namaBerkas,
      tipeBerkas: item.tipeBerkas,
      ukuranByte: item.ukuranByte,
    });
  }
  return peta;
}

export type HasilSimpanPengumpulan =
  | { ok: true; idUnggah: string }
  | { ok: false; alasan: "tidak-ditemukan" | "sudah-dikumpulkan" };

type BarisSimpan = {
  jumlah_target: number | string;
  sudah_dikumpulkan: boolean | null;
  id_unggah: string | null;
  jumlah_berkas: number | string;
};

const SQL_SIMPAN_PENGUMPULAN = `
  WITH target AS (
    SELECT pm.id_penugasan
    FROM remindu.penugasan_mahasiswa pm
    INNER JOIN remindu.tugas t ON t.id_tugas = pm.id_tugas
    WHERE pm.id_penugasan = $1
      AND pm.id_mahasiswa = $2
      AND t.waktu_terbit <= $5
  ),
  cek AS (
    SELECT
      target.id_penugasan,
      EXISTS (
        SELECT 1
        FROM remindu.pengumpulan p
        WHERE p.id_penugasan = target.id_penugasan
          AND p.hasil = 'Berhasil'
          AND p.waktu_unggah <= $5
      ) AS sudah_dikumpulkan
    FROM target
  ),
  baru AS (
    INSERT INTO remindu.pengumpulan (id_unggah, id_penugasan, waktu_unggah, hasil)
    SELECT
      'UB' || lpad(nextval('remindu.nomor_unggah_baru')::text, 6, '0'),
      cek.id_penugasan,
      $5::timestamptz,
      'Berhasil'
    FROM cek
    WHERE NOT cek.sudah_dikumpulkan
    RETURNING id_unggah
  ),
  berkas AS (
    INSERT INTO remindu.pengumpulan_berkas
      (id_unggah, nama_berkas, tipe_berkas, ukuran_byte, isi_base64)
    SELECT baru.id_unggah, $3, $4, $6, $7
    FROM baru
    RETURNING id_unggah
  )
  SELECT
    (SELECT count(*)::int FROM target) AS jumlah_target,
    COALESCE((SELECT bool_or(cek.sudah_dikumpulkan) FROM cek), false) AS sudah_dikumpulkan,
    (SELECT id_unggah FROM baru) AS id_unggah,
    (SELECT count(*)::int FROM berkas) AS jumlah_berkas
`;

let klienSql: ReturnType<typeof neon> | null = null;

function getSql() {
  if (klienSql) return klienSql;
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL belum diatur. Isi di .env.local (lokal) atau Environment Variables (Vercel).",
    );
  }
  klienSql = neon(url);
  return klienSql;
}

export type InputSimpanPengumpulan = {
  idMahasiswa: string;
  idPenugasan: string;
  namaBerkas: string;
  tipeBerkas: string;
  ukuranByte: number;
  isiBase64: string;
  now: Date;
};

/**
 * Simpan satu pengumpulan `Berhasil` + berkas secara atomik (satu transaksi).
 *
 * Aturan:
 * - penugasan harus milik mahasiswa dan tugas sudah terbit as-of `now`;
 * - hanya boleh bila belum ada pengumpulan `Berhasil` dengan `waktu_unggah <= now`;
 * - kunci advisory per penugasan membuat permintaan bersamaan berurutan,
 *   sehingga tidak pernah ada dua `Berhasil` baru untuk penugasan yang sama.
 */
export async function simpanPengumpulan(
  input: InputSimpanPengumpulan,
): Promise<HasilSimpanPengumpulan> {
  const [, hasilSimpan] = await getSql().transaction((txn) => [
    txn.query("select pg_advisory_xact_lock(hashtext($1), hashtext($2))", [
      "remindu:kumpul",
      input.idPenugasan,
    ]),
    txn.query(SQL_SIMPAN_PENGUMPULAN, [
      input.idPenugasan,
      input.idMahasiswa,
      input.namaBerkas,
      input.tipeBerkas,
      input.now,
      input.ukuranByte,
      input.isiBase64,
    ]),
  ]);

  const baris = (hasilSimpan as unknown as BarisSimpan[])[0];
  if (!baris) {
    throw new Error("Tidak ada hasil dari penyimpanan pengumpulan.");
  }

  const jumlahTarget = Number(baris.jumlah_target ?? 0);
  if (jumlahTarget === 0) {
    return { ok: false, alasan: "tidak-ditemukan" };
  }

  const idUnggah = baris.id_unggah;
  if (!idUnggah) {
    return { ok: false, alasan: "sudah-dikumpulkan" };
  }

  if (Number(baris.jumlah_berkas ?? 0) !== 1) {
    throw new Error("Berkas pengumpulan gagal disimpan.");
  }

  return { ok: true, idUnggah };
}
