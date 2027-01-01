/**
 * Konstanta sesi yang aman diimpor di beberapa runtime (termasuk Proxy),
 * tanpa ketergantungan pada `server-only` atau API Node.
 */
export const NAMA_COOKIE_SESI = "remindu_sesi";
export const DURASI_SESI_DETIK = 8 * 60 * 60;
export const PANJANG_MINIMAL_RAHASIA_SESI = 32;

/** Peran pengguna yang bisa masuk ke RemindU. Token lama tanpa `peran` = mahasiswa. */
export type PeranSesi = "mahasiswa" | "dosen" | "admin";
