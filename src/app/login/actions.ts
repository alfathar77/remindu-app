"use server";

import { compare } from "bcryptjs";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import type { StatusLogin } from "@/app/login/status";
import { getDb } from "@/db";
import { dosen, mahasiswa } from "@/db/schema";
import { pesanErrorAman } from "@/lib/errors";
import {
  buatTokenSesi,
  isSesiDikonfigurasi,
  NAMA_COOKIE_SESI,
  opsiCookieSesi,
  type PeranSesi,
} from "@/lib/sesi";
import { getNow } from "@/lib/waktu";

/**
 * Hash bcrypt tiruan untuk menyamakan waktu respons saat email tidak ditemukan
 * (mencegah enumerasi akun lewat timing). Bukan sandi akun mana pun.
 */
const HASH_TIRUAN =
  "$2b$10$JpkLal/OVf4S3gWK8g9Xj.EiSh0LA.RgX4gWtTHtmldoe2un0kQ3K";

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PESAN_KREDENSIAL_SALAH = "Email atau kata sandi salah.";

type AkunDitemukan = {
  peran: PeranSesi;
  id: string;
  hash: string;
};

/**
 * Login mahasiswa maupun dosen: cari email di tabel `mahasiswa` lalu `dosen`,
 * verifikasi sandi terhadap hash bcrypt, set cookie sesi bertanda tangan sesuai
 * peran, lalu arahkan ke ruang yang sesuai (/dashboard atau /dosen).
 */
export async function masuk(
  _statusSebelumnya: StatusLogin,
  formData: FormData,
): Promise<StatusLogin> {
  const emailMentah = formData.get("email");
  const sandiMentah = formData.get("sandi");
  const email =
    typeof emailMentah === "string" ? emailMentah.trim().toLowerCase() : "";
  const sandi = typeof sandiMentah === "string" ? sandiMentah : "";

  if (!email || !sandi) {
    return { pesanError: "Email dan kata sandi wajib diisi." };
  }
  if (email.length > 254 || sandi.length > 200 || !POLA_EMAIL.test(email)) {
    return { pesanError: PESAN_KREDENSIAL_SALAH };
  }
  if (!isSesiDikonfigurasi()) {
    return {
      pesanError:
        "Login belum dapat diproses karena SESSION_SECRET di server belum diatur dengan benar.",
    };
  }

  let akun: AkunDitemukan | null = null;

  try {
    const db = getDb();
    const barisMahasiswa = await db
      .select({
        id: mahasiswa.idMahasiswa,
        hash: mahasiswa.kataSandiHash,
      })
      .from(mahasiswa)
      .where(eq(mahasiswa.email, email))
      .limit(1);

    if (barisMahasiswa[0]) {
      akun = {
        peran: "mahasiswa",
        id: barisMahasiswa[0].id,
        hash: barisMahasiswa[0].hash,
      };
    } else {
      const barisDosen = await db
        .select({
          id: dosen.idDosen,
          hash: dosen.kataSandiHash,
        })
        .from(dosen)
        .where(eq(dosen.email, email))
        .limit(1);

      if (barisDosen[0]) {
        akun = {
          peran: "dosen",
          id: barisDosen[0].id,
          hash: barisDosen[0].hash,
        };
      }
    }
  } catch (error) {
    console.error(
      "[login] Gagal membaca data akun:",
      pesanErrorAman(error, "kesalahan database"),
    );
    return {
      pesanError: "Terjadi kendala pada server. Coba lagi beberapa saat lagi.",
    };
  }

  let cocok = false;
  try {
    cocok = await compare(sandi, akun?.hash ?? HASH_TIRUAN);
  } catch (error) {
    console.error(
      "[login] Gagal memverifikasi kata sandi:",
      pesanErrorAman(error, "kesalahan verifikasi"),
    );
    cocok = false;
  }

  if (!akun || !cocok) {
    return { pesanError: PESAN_KREDENSIAL_SALAH };
  }

  let token: string;
  try {
    token = buatTokenSesi(akun.id, getNow(), akun.peran);
  } catch (error) {
    console.error(
      "[login] Gagal membuat sesi:",
      pesanErrorAman(error, "kesalahan konfigurasi sesi"),
    );
    return {
      pesanError:
        "Login belum dapat diproses karena konfigurasi sesi/waktu di server belum lengkap.",
    };
  }

  const toko = await cookies();
  toko.set(NAMA_COOKIE_SESI, token, opsiCookieSesi());
  redirect(akun.peran === "dosen" ? "/dosen" : "/dashboard");
}

/** Logout: hapus cookie sesi lalu kembali ke halaman login. */
export async function keluar(): Promise<void> {
  const toko = await cookies();
  toko.delete(NAMA_COOKIE_SESI);
  redirect("/login");
}
