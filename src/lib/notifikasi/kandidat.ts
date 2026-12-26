import "server-only";

import { and, asc, eq, gt, lte, notExists, sql } from "drizzle-orm";

import { getDb } from "@/db";
import {
  mahasiswa,
  mataKuliah,
  notifikasi,
  pengumpulan,
  penugasanMahasiswa,
  tugas,
  tugasDetail,
  telegramMahasiswa,
} from "@/db/schema";

import { JENDELA_PENGINGAT, type JenisPengingat } from "./jenis";

export type KandidatPengingat = {
  idPenugasan: string;
  idTugas: string;
  idMahasiswa: string;
  idMk: string;
  kodeMk: string;
  namaMk: string;
  judul: string;
  tenggat: Date;
  jenis: JenisPengingat;
  chatIdTelegram: string | null;
};

/**
 * Kandidat pengingat as-of `now` untuk satu jenis:
 * - hanya penugasan reguler lewat `penugasan_mahasiswa` (data uji tidak ikut);
 * - tugas sudah terbit pada `now`;
 * - `tenggat` berada di jendela jenis tersebut (lihat `JENDELA_PENGINGAT`);
 * - belum ada pengumpulan `Berhasil` dengan `waktu_unggah <= now`;
 * - belum ada notifikasi untuk `(id_penugasan, jenis)`.
 */
export async function cariKandidatPengingat(
  jenis: JenisPengingat,
  now: Date,
  batas = 500,
): Promise<KandidatPengingat[]> {
  const db = getDb();
  const jendela = JENDELA_PENGINGAT[jenis];
  const batasBawah = new Date(now.getTime() + jendela.sisaMinMs);
  const batasAtas = new Date(now.getTime() + jendela.sisaMaksMs);

  const baris = await db
    .select({
      idPenugasan: penugasanMahasiswa.idPenugasan,
      idTugas: penugasanMahasiswa.idTugas,
      idMahasiswa: penugasanMahasiswa.idMahasiswa,
      idMk: mataKuliah.idMk,
      kodeMk: mataKuliah.kodeMk,
      namaMk: mataKuliah.namaMk,
      judul: tugasDetail.judul,
      tenggat: tugas.tenggat,
      chatIdTelegram: telegramMahasiswa.chatId,
    })
    .from(penugasanMahasiswa)
    .innerJoin(tugas, eq(tugas.idTugas, penugasanMahasiswa.idTugas))
    .innerJoin(tugasDetail, eq(tugasDetail.idTugas, tugas.idTugas))
    .innerJoin(mataKuliah, eq(mataKuliah.idMk, tugasDetail.idMk))
    .innerJoin(
      mahasiswa,
      eq(mahasiswa.idMahasiswa, penugasanMahasiswa.idMahasiswa),
    )
    .leftJoin(
      telegramMahasiswa,
      and(
        eq(telegramMahasiswa.idMahasiswa, penugasanMahasiswa.idMahasiswa),
        eq(telegramMahasiswa.aktif, true),
      ),
    )
    .where(
      and(
        lte(tugas.waktuTerbit, now),
        gt(tugas.tenggat, batasBawah),
        lte(tugas.tenggat, batasAtas),
        notExists(
          db
            .select({ satu: sql`1` })
            .from(pengumpulan)
            .where(
              and(
                eq(pengumpulan.idPenugasan, penugasanMahasiswa.idPenugasan),
                eq(pengumpulan.hasil, "Berhasil"),
                lte(pengumpulan.waktuUnggah, now),
              ),
            ),
        ),
        notExists(
          db
            .select({ satu: sql`1` })
            .from(notifikasi)
            .where(
              and(
                eq(notifikasi.idPenugasan, penugasanMahasiswa.idPenugasan),
                eq(notifikasi.jenis, jenis),
              ),
            ),
        ),
      ),
    )
    .orderBy(asc(tugas.tenggat), asc(penugasanMahasiswa.idPenugasan))
    .limit(batas);

  return baris.map((item) => ({ ...item, jenis }));
}
