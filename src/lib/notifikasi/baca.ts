import "server-only";

import { and, asc, desc, eq, inArray, lte } from "drizzle-orm";

import { getDb } from "@/db";
import {
  mataKuliah,
  notifikasi,
  notifikasiKanal,
  penugasanMahasiswa,
  tugas,
  tugasDetail,
} from "@/db/schema";

import { sebagaiJenisPengingat, type JenisPengingat } from "./jenis";

/**
 * Query baca notifikasi untuk UI (server-only).
 *
 * Semua query dibatasi pada penugasan milik mahasiswa yang login dan
 * `dibuat_pada <= now`, sehingga notifikasi di masa depan (mis. setelah override
 * `APP_NOW` dimajukan lalu dikembalikan) tidak tampil lebih awal. Tidak ada
 * `chat_id` maupun data rahasia yang dibaca di sini.
 */

export type KanalNotifikasiUI = "dalam_aplikasi" | "telegram";
export type StatusKanalUI =
  | "menunggu"
  | "mengirim"
  | "terkirim"
  | "gagal"
  | "dilewati";

export type PengingatDashboard = {
  idNotifikasi: string;
  idPenugasan: string;
  jenis: JenisPengingat;
  dibuatPada: Date;
  judul: string;
  kodeMk: string;
  namaMk: string;
  tenggat: Date;
};

export type KanalPengingat = {
  kanal: KanalNotifikasiUI;
  status: StatusKanalUI;
  percobaan: number;
  bisaDiulang: boolean;
  waktuKirim: Date | null;
  galat: string | null;
};

export type PengingatTugas = {
  idNotifikasi: string;
  jenis: JenisPengingat;
  dibuatPada: Date;
  kanal: KanalPengingat[];
};

function sebagaiKanalUI(nilai: string): KanalNotifikasiUI {
  return nilai === "telegram" ? "telegram" : "dalam_aplikasi";
}

function sebagaiStatusKanalUI(nilai: string): StatusKanalUI {
  switch (nilai) {
    case "menunggu":
    case "mengirim":
    case "terkirim":
    case "gagal":
    case "dilewati":
      return nilai;
    default:
      return "menunggu";
  }
}

/** Pengingat dalam aplikasi terbaru milik mahasiswa (maks. `batas`). */
export async function ambilPengingatDashboard(
  idMahasiswa: string,
  now: Date,
  batas = 5,
): Promise<PengingatDashboard[]> {
  const db = getDb();
  const baris = await db
    .select({
      idNotifikasi: notifikasi.idNotifikasi,
      idPenugasan: notifikasi.idPenugasan,
      jenis: notifikasi.jenis,
      dibuatPada: notifikasi.dibuatPada,
      judul: tugasDetail.judul,
      kodeMk: mataKuliah.kodeMk,
      namaMk: mataKuliah.namaMk,
      tenggat: tugas.tenggat,
    })
    .from(notifikasi)
    .innerJoin(
      penugasanMahasiswa,
      and(
        eq(penugasanMahasiswa.idPenugasan, notifikasi.idPenugasan),
        eq(penugasanMahasiswa.idMahasiswa, idMahasiswa),
      ),
    )
    .innerJoin(tugas, eq(tugas.idTugas, penugasanMahasiswa.idTugas))
    .innerJoin(tugasDetail, eq(tugasDetail.idTugas, tugas.idTugas))
    .innerJoin(mataKuliah, eq(mataKuliah.idMk, tugasDetail.idMk))
    .innerJoin(
      notifikasiKanal,
      and(
        eq(notifikasiKanal.idNotifikasi, notifikasi.idNotifikasi),
        eq(notifikasiKanal.kanal, "dalam_aplikasi"),
        eq(notifikasiKanal.status, "terkirim"),
      ),
    )
    .where(
      and(
        lte(notifikasi.dibuatPada, now),
        lte(tugas.waktuTerbit, now),
      ),
    )
    .orderBy(desc(notifikasi.dibuatPada), asc(notifikasi.idNotifikasi))
    .limit(batas);

  return baris.map((item) => ({
    ...item,
    jenis: sebagaiJenisPengingat(item.jenis),
  }));
}

/**
 * Riwayat pengingat untuk satu penugasan milik mahasiswa beserta status
 * kanal dalam aplikasi dan Telegram. Kosong bila belum ada pengingat as-of now.
 */
export async function ambilPengingatTugas(
  idMahasiswa: string,
  idPenugasan: string,
  now: Date,
): Promise<PengingatTugas[]> {
  const db = getDb();
  const daftar = await db
    .select({
      idNotifikasi: notifikasi.idNotifikasi,
      jenis: notifikasi.jenis,
      dibuatPada: notifikasi.dibuatPada,
    })
    .from(notifikasi)
    .innerJoin(
      penugasanMahasiswa,
      and(
        eq(penugasanMahasiswa.idPenugasan, notifikasi.idPenugasan),
        eq(penugasanMahasiswa.idMahasiswa, idMahasiswa),
      ),
    )
    .where(
      and(
        eq(notifikasi.idPenugasan, idPenugasan),
        lte(notifikasi.dibuatPada, now),
      ),
    )
    .orderBy(asc(notifikasi.dibuatPada), asc(notifikasi.idNotifikasi))
    .limit(5);

  if (daftar.length === 0) return [];

  const idNotifikasi = daftar.map((item) => item.idNotifikasi);
  const barisKanal = await db
    .select({
      idNotifikasi: notifikasiKanal.idNotifikasi,
      kanal: notifikasiKanal.kanal,
      status: notifikasiKanal.status,
      percobaan: notifikasiKanal.percobaan,
      bisaDiulang: notifikasiKanal.bisaDiulang,
      waktuKirim: notifikasiKanal.waktuKirim,
      galat: notifikasiKanal.galat,
    })
    .from(notifikasiKanal)
    .where(inArray(notifikasiKanal.idNotifikasi, idNotifikasi));

  const petaKanal = new Map<string, KanalPengingat[]>();
  for (const baris of barisKanal) {
    const daftarKanal = petaKanal.get(baris.idNotifikasi) ?? [];
    daftarKanal.push({
      kanal: sebagaiKanalUI(baris.kanal),
      status: sebagaiStatusKanalUI(baris.status),
      percobaan: baris.percobaan,
      bisaDiulang: baris.bisaDiulang,
      waktuKirim: baris.waktuKirim,
      galat: baris.galat,
    });
    petaKanal.set(baris.idNotifikasi, daftarKanal);
  }
  for (const daftarKanal of petaKanal.values()) {
    daftarKanal.sort(
      (a, b) =>
        (a.kanal === "dalam_aplikasi" ? 0 : 1) -
        (b.kanal === "dalam_aplikasi" ? 0 : 1),
    );
  }

  return daftar.map((item) => ({
    idNotifikasi: item.idNotifikasi,
    jenis: sebagaiJenisPengingat(item.jenis),
    dibuatPada: item.dibuatPada,
    kanal: petaKanal.get(item.idNotifikasi) ?? [],
  }));
}
