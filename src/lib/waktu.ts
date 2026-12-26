import "server-only";

/**
 * Satu-satunya sumber waktu "sekarang" untuk aplikasi.
 *
 * - Bila env APP_NOW diisi (ISO 8601 lengkap dengan offset, mis.
 *   `2026-10-15T08:00:00+07:00`), nilai itu yang dipakai sebagai "sekarang".
 * - Bila kosong, memakai jam sistem.
 *
 * Jangan memanggil `new Date()` langsung di tempat lain untuk logika bisnis;
 * gunakan `getNow()` agar seluruh aplikasi konsisten saat demo.
 */

export const ZONA_WAKTU = "Asia/Jakarta";

export type SumberWaktu = "APP_NOW" | "jam-sistem";

export type InfoWaktu = {
  now: Date;
  sumber: SumberWaktu;
  /** Nilai mentah APP_NOW bila dipakai, selain itu null. */
  nilaiAppNow: string | null;
};

const POLA_ISO_DENGAN_OFFSET =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

function bacaWaktu(): InfoWaktu {
  const mentah = process.env.APP_NOW?.trim();
  if (!mentah) {
    return { now: new Date(), sumber: "jam-sistem", nilaiAppNow: null };
  }

  if (!POLA_ISO_DENGAN_OFFSET.test(mentah)) {
    throw new Error(
      `APP_NOW tidak valid: "${mentah}". Gunakan format ISO 8601 dengan offset, misalnya 2026-10-15T08:00:00+07:00.`,
    );
  }

  const now = new Date(mentah);
  if (Number.isNaN(now.getTime())) {
    throw new Error(
      `APP_NOW tidak valid: "${mentah}". Tanggal tidak dapat dibaca.`,
    );
  }

  return { now, sumber: "APP_NOW", nilaiAppNow: mentah };
}

/** Waktu "sekarang" aplikasi (APP_NOW atau jam sistem). */
export function getNow(): Date {
  return bacaWaktu().now;
}

/** Seperti getNow(), ditambah keterangan sumber waktu untuk halaman diagnostik. */
export function getNowInfo(): InfoWaktu {
  return bacaWaktu();
}

const FORMAT_TANGGAL_JAM = new Intl.DateTimeFormat("id-ID", {
  timeZone: ZONA_WAKTU,
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const FORMAT_TANGGAL = new Intl.DateTimeFormat("id-ID", {
  timeZone: ZONA_WAKTU,
  day: "numeric",
  month: "long",
  year: "numeric",
});

const FORMAT_JAM = new Intl.DateTimeFormat("id-ID", {
  timeZone: ZONA_WAKTU,
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

/** Contoh: "15 Okt 2026, 08.00 WIB". */
export function formatTanggalJam(tanggal: Date): string {
  return `${FORMAT_TANGGAL_JAM.format(tanggal)} WIB`;
}

/** Contoh: "15 Oktober 2026". */
export function formatTanggal(tanggal: Date): string {
  return FORMAT_TANGGAL.format(tanggal);
}

/** Contoh: "08.00 WIB". */
export function formatJam(tanggal: Date): string {
  return `${FORMAT_JAM.format(tanggal)} WIB`;
}
