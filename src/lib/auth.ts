import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { getDb } from "@/db";
import { dosen, kelas, mahasiswa } from "@/db/schema";
import {
  NAMA_COOKIE_SESI,
  verifikasiTokenSesi,
  type PeranSesi,
} from "@/lib/sesi";
import { getNow } from "@/lib/waktu";

/**
 * Data Access Layer (DAL) autentikasi RemindU (mahasiswa & dosen).
 *
 * Semua pemeriksaan sesi dilakukan di server: verifikasi tanda tangan + masa
 * berlaku token, lalu ambil ulang data pengguna dari database sesuai `peran`
 * pada token. Cookie hanya membawa id yang ditandatangani; tidak pernah
 * dipercaya begitu saja. Token lama tanpa `peran` tetap dianggap mahasiswa.
 */

export type MahasiswaSesi = {
  idMahasiswa: string;
  nama: string;
  email: string;
  idKelas: string;
  bidang: string;
  kelas: string;
};

export type DosenSesi = {
  idDosen: string;
  nama: string;
  email: string;
};

export type SesiTerverifikasi = {
  peran: PeranSesi;
  id: string;
};

const bacaSesiToken = cache(async (): Promise<SesiTerverifikasi | null> => {
  const toko = await cookies();
  const token = toko.get(NAMA_COOKIE_SESI)?.value;
  if (!token) return null;

  let hasil;
  try {
    hasil = verifikasiTokenSesi(token, getNow());
  } catch {
    return null;
  }
  if (!hasil.valid) return null;

  return { peran: hasil.data.peran, id: hasil.data.sub };
});

async function ambilMahasiswa(idMahasiswa: string): Promise<MahasiswaSesi | null> {
  const baris = await getDb()
    .select({
      idMahasiswa: mahasiswa.idMahasiswa,
      nama: mahasiswa.nama,
      email: mahasiswa.email,
      idKelas: mahasiswa.idKelas,
      bidang: kelas.bidang,
      kelas: kelas.kelas,
    })
    .from(mahasiswa)
    .innerJoin(kelas, eq(kelas.idKelas, mahasiswa.idKelas))
    .where(eq(mahasiswa.idMahasiswa, idMahasiswa))
    .limit(1);

  return baris[0] ?? null;
}

async function ambilDosen(idDosen: string): Promise<DosenSesi | null> {
  const baris = await getDb()
    .select({
      idDosen: dosen.idDosen,
      nama: dosen.nama,
      email: dosen.email,
    })
    .from(dosen)
    .where(eq(dosen.idDosen, idDosen))
    .limit(1);

  return baris[0] ?? null;
}

const bacaMahasiswaSaatIni = cache(async (): Promise<MahasiswaSesi | null> => {
  const sesi = await bacaSesiToken();
  if (!sesi || sesi.peran !== "mahasiswa") return null;
  return ambilMahasiswa(sesi.id);
});

const bacaDosenSaatIni = cache(async (): Promise<DosenSesi | null> => {
  const sesi = await bacaSesiToken();
  if (!sesi || sesi.peran !== "dosen") return null;
  return ambilDosen(sesi.id);
});

/**
 * Mahasiswa yang sedang login, atau null bila belum/tidak valid (termasuk bila
 * sesi yang aktif adalah sesi dosen). Dipanggil di dalam <Suspense>.
 */
export async function getMahasiswaSaatIni(): Promise<MahasiswaSesi | null> {
  return bacaMahasiswaSaatIni();
}

/** Dosen yang sedang login, atau null bila belum/tidak valid. */
export async function getDosenSaatIni(): Promise<DosenSesi | null> {
  return bacaDosenSaatIni();
}

/**
 * Peran sesi yang masih valid di database (untuk pengalihan di halaman login),
 * atau null bila belum masuk / token tidak valid.
 */
export async function getPeranSesiValid(): Promise<PeranSesi | null> {
  const sesi = await bacaSesiToken();
  if (!sesi) return null;
  if (sesi.peran === "admin") return "admin";
  if (sesi.peran === "dosen") {
    return (await ambilDosen(sesi.id)) ? "dosen" : null;
  }
  return (await ambilMahasiswa(sesi.id)) ? "mahasiswa" : null;
}

/**
 * Wajib login sebagai mahasiswa: tanpa sesi → /login; sesi dosen → /dosen.
 */
export async function wajibMahasiswa(): Promise<MahasiswaSesi> {
  const sesi = await bacaSesiToken();
  if (!sesi) redirect("/login");
  if (sesi.peran !== "mahasiswa") redirect(sesi.peran === "admin" ? "/admin" : "/dosen");

  const profil = await ambilMahasiswa(sesi.id);
  if (!profil) redirect("/login");
  return profil;
}

/**
 * Wajib login sebagai dosen: tanpa sesi → /login; sesi mahasiswa → /dashboard.
 */
export async function wajibDosen(): Promise<DosenSesi> {
  const sesi = await bacaSesiToken();
  if (!sesi) redirect("/login");
  if (sesi.peran !== "dosen") redirect(sesi.peran === "admin" ? "/admin" : "/dashboard");

  const profil = await ambilDosen(sesi.id);
  if (!profil) redirect("/login");
  return profil;
}

export async function wajibAdmin(): Promise<void> {
  const sesi = await bacaSesiToken();
  if (sesi?.peran !== "admin") redirect("/login");
}
