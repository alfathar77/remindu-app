import "server-only";

import { and, asc, eq, inArray, lte } from "drizzle-orm";

import { getDb } from "@/db";
import {
  mataKuliah,
  penugasanMahasiswa,
  pengumpulan,
  tugas,
  tugasDetail,
} from "@/db/schema";
import {
  prosesTugasMahasiswa,
  type TugasDiproses,
} from "@/lib/status-tugas";

/**
 * Data Access Layer tugas mahasiswa (server-only).
 *
 * Semua query dimulai dari `penugasan_mahasiswa` milik mahasiswa yang login,
 * sehingga data uji (T-xx / P-xx) dan tugas mahasiswa lain tidak pernah ikut
 * terbaca. Tugas yang belum terbit dan pengumpulan di masa depan disaring
 * terhadap `now` (berasal dari `getNow()` di pemanggil).
 */
export async function ambilTugasDiprosesMahasiswa(
  idMahasiswa: string,
  now: Date,
): Promise<TugasDiproses[]> {
  const db = getDb();

  const barisTugas = await db
    .select({
      idPenugasan: penugasanMahasiswa.idPenugasan,
      idTugas: penugasanMahasiswa.idTugas,
      idMk: mataKuliah.idMk,
      kodeMk: mataKuliah.kodeMk,
      namaMk: mataKuliah.namaMk,
      sks: mataKuliah.sks,
      jenis: tugas.jenis,
      judul: tugasDetail.judul,
      waktuTerbit: tugas.waktuTerbit,
      tenggat: tugas.tenggat,
      estimasiJam: tugas.estimasiJam,
    })
    .from(penugasanMahasiswa)
    .innerJoin(tugas, eq(tugas.idTugas, penugasanMahasiswa.idTugas))
    .innerJoin(tugasDetail, eq(tugasDetail.idTugas, tugas.idTugas))
    .innerJoin(mataKuliah, eq(mataKuliah.idMk, tugasDetail.idMk))
    .where(
      and(
        eq(penugasanMahasiswa.idMahasiswa, idMahasiswa),
        lte(tugas.waktuTerbit, now),
      ),
    )
    .orderBy(asc(tugas.tenggat), asc(penugasanMahasiswa.idPenugasan));

  if (barisTugas.length === 0) return [];

  const idPenugasan = barisTugas.map((baris) => baris.idPenugasan);

  const barisPengumpulan = await db
    .select({
      idUnggah: pengumpulan.idUnggah,
      idPenugasan: pengumpulan.idPenugasan,
      waktuUnggah: pengumpulan.waktuUnggah,
      hasil: pengumpulan.hasil,
    })
    .from(pengumpulan)
    .where(
      and(
        inArray(pengumpulan.idPenugasan, idPenugasan),
        lte(pengumpulan.waktuUnggah, now),
      ),
    )
    .orderBy(asc(pengumpulan.waktuUnggah), asc(pengumpulan.idUnggah));

  return prosesTugasMahasiswa(barisTugas, barisPengumpulan, now);
}
