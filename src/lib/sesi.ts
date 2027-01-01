import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import {
  DURASI_SESI_DETIK,
  NAMA_COOKIE_SESI,
  PANJANG_MINIMAL_RAHASIA_SESI,
  type PeranSesi,
} from "./konstanta-sesi";

export { DURASI_SESI_DETIK, NAMA_COOKIE_SESI, PANJANG_MINIMAL_RAHASIA_SESI };
export type { PeranSesi };

/**
 * Sesi login RemindU: token stateless bertanda tangan HMAC-SHA256.
 *
 * - Isi token hanya `{ sub: id pengguna, peran, iat, exp }` (tanpa sandi/hash/email).
 * - `peran` = "mahasiswa" (sub = id_mahasiswa) atau "dosen" (sub = id_dosen).
 *   Token lama tanpa `peran` tetap valid dan diperlakukan sebagai mahasiswa.
 * - Rahasia diambil dari env `SESSION_SECRET` (minimal 32 karakter), dibaca
 *   saat fungsi dipanggil (bukan saat modul dimuat) agar build tidak butuh env.
 * - Waktu kedaluwarsa memakai `getNow()` di pemanggil, konsisten dengan aturan
 *   `APP_NOW`.
 */

export type DataTokenSesi = {
  sub: string;
  peran: PeranSesi;
  iat: number;
  exp: number;
};

export type HasilVerifikasiSesi =
  | { valid: true; data: DataTokenSesi }
  | {
      valid: false;
      alasan:
        | "tidak-ada"
        | "format"
        | "tanda-tangan"
        | "kedaluwarsa"
        | "konfigurasi";
    };

const BATAS_PANJANG_TOKEN = 2048;

function bacaRahasiaSesi(): string {
  const rahasia = process.env.SESSION_SECRET?.trim();
  if (!rahasia || rahasia.length < PANJANG_MINIMAL_RAHASIA_SESI) {
    throw new Error(
      `SESSION_SECRET belum diatur atau kurang dari ${PANJANG_MINIMAL_RAHASIA_SESI} karakter.`,
    );
  }
  return rahasia;
}

/** True bila `SESSION_SECRET` ada dan cukup panjang. Tidak membuka koneksi apa pun. */
export function isSesiDikonfigurasi(): boolean {
  const rahasia = process.env.SESSION_SECRET?.trim();
  return Boolean(rahasia && rahasia.length >= PANJANG_MINIMAL_RAHASIA_SESI);
}

function keDetik(tanggal: Date): number {
  return Math.floor(tanggal.getTime() / 1000);
}

function tandaTangani(payloadBase64: string, rahasia: string): string {
  return createHmac("sha256", rahasia).update(payloadBase64).digest("base64url");
}

/** Buat token sesi bertanda tangan untuk mahasiswa/dosen tertentu. */
export function buatTokenSesi(
  sub: string,
  sekarang: Date,
  peran: PeranSesi = "mahasiswa",
): string {
  const rahasia = bacaRahasiaSesi();
  const iat = keDetik(sekarang);
  const data: DataTokenSesi = {
    sub,
    peran,
    iat,
    exp: iat + DURASI_SESI_DETIK,
  };
  const payloadBase64 = Buffer.from(JSON.stringify(data), "utf8").toString(
    "base64url",
  );
  return `${payloadBase64}.${tandaTangani(payloadBase64, rahasia)}`;
}

/** Verifikasi tanda tangan, format, dan masa berlaku token sesi. */
export function verifikasiTokenSesi(
  token: string | null | undefined,
  sekarang: Date,
): HasilVerifikasiSesi {
  if (!token) return { valid: false, alasan: "tidak-ada" };

  let rahasia: string;
  try {
    rahasia = bacaRahasiaSesi();
  } catch {
    return { valid: false, alasan: "konfigurasi" };
  }

  if (token.length > BATAS_PANJANG_TOKEN) {
    return { valid: false, alasan: "format" };
  }

  const bagian = token.split(".");
  if (bagian.length !== 2) return { valid: false, alasan: "format" };

  const [payloadBase64, tandaTangan] = bagian;
  if (!payloadBase64 || !tandaTangan) {
    return { valid: false, alasan: "format" };
  }

  const diharapkan = tandaTangani(payloadBase64, rahasia);
  const a = Buffer.from(tandaTangan, "utf8");
  const b = Buffer.from(diharapkan, "utf8");
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { valid: false, alasan: "tanda-tangan" };
  }

  let data: unknown;
  try {
    data = JSON.parse(
      Buffer.from(payloadBase64, "base64url").toString("utf8"),
    );
  } catch {
    return { valid: false, alasan: "format" };
  }

  if (typeof data !== "object" || data === null) {
    return { valid: false, alasan: "format" };
  }

  const { sub, peran, iat, exp } = data as Record<string, unknown>;
  if (
    typeof sub !== "string" ||
    sub.trim() === "" ||
    typeof iat !== "number" ||
    !Number.isInteger(iat) ||
    typeof exp !== "number" ||
    !Number.isInteger(exp) ||
    exp <= iat
  ) {
    return { valid: false, alasan: "format" };
  }
  if (peran !== undefined && peran !== "mahasiswa" && peran !== "dosen" && peran !== "admin") {
    return { valid: false, alasan: "format" };
  }

  if (keDetik(sekarang) >= exp) {
    return { valid: false, alasan: "kedaluwarsa" };
  }

  return {
    valid: true,
    data: { sub, peran: peran ?? "mahasiswa", iat, exp },
  };
}

/** Atribut cookie sesi: HttpOnly, SameSite=Lax, Secure di produksi, 8 jam. */
export function opsiCookieSesi(maksAgeDetik: number = DURASI_SESI_DETIK) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maksAgeDetik,
  };
}
