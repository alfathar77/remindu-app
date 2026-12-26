/**
 * Validasi murni input "Terbitkan tugas baru" di ruang dosen (aman untuk
 * klien & server). Tidak mengakses database; server tetap memvalidasi ulang.
 */

export const JENIS_TUGAS_BARU = [
  "Analisis",
  "Laporan",
  "Latihan",
  "Proyek",
] as const;
export type JenisTugasBaru = (typeof JENIS_TUGAS_BARU)[number];

export const BATAS_JUDUL_MIN = 3;
export const BATAS_JUDUL_MAKS = 120;
export const ESTIMASI_JAM_MIN = 1;
export const ESTIMASI_JAM_MAKS = 24;

export const POLA_ID_KELAS_MK = /^[A-Za-z0-9_-]{1,32}$/;
export const POLA_ID_TUGAS_BARU = /^B\d{4}$/;

/** Rapikan judul: spasi berlebih dihilangkan, trim awal/akhir. */
export function normalisasiJudul(judul: string): string {
  return judul.replace(/\s+/g, " ").trim();
}

export function apakahJenisTugasBaru(nilai: string): nilai is JenisTugasBaru {
  return (JENIS_TUGAS_BARU as readonly string[]).includes(nilai);
}

export function validasiJudulTugas(judul: string): string | null {
  const bersih = normalisasiJudul(judul);
  if (bersih.length < BATAS_JUDUL_MIN) {
    return `Judul tugas minimal ${BATAS_JUDUL_MIN} karakter.`;
  }
  if (bersih.length > BATAS_JUDUL_MAKS) {
    return `Judul tugas maksimal ${BATAS_JUDUL_MAKS} karakter.`;
  }
  return null;
}

/** Estimasi pengerjaan: bilangan bulat 1–24 jam. */
export function parseEstimasiJam(nilaiMentah: string): number | null {
  const bersih = nilaiMentah.trim();
  if (!/^\d{1,2}$/.test(bersih)) return null;
  const angka = Number(bersih);
  if (
    !Number.isInteger(angka) ||
    angka < ESTIMASI_JAM_MIN ||
    angka > ESTIMASI_JAM_MAKS
  ) {
    return null;
  }
  return angka;
}

export type HasilParseTenggat =
  | { ok: true; tanggal: Date }
  | { ok: false; pesan: string };

const POLA_TENGGAT_LOKAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const OFFSET_WIB_MS = 7 * 60 * 60 * 1000;

/**
 * Parse nilai `<input type="datetime-local">` sebagai waktu Asia/Jakarta (WIB,
 * UTC+7). Menolak tanggal yang tidak ada di kalender (mis. 31 Februari).
 */
export function parseTenggatWib(nilai: string): HasilParseTenggat {
  const cocok = POLA_TENGGAT_LOKAL.exec(nilai.trim());
  if (!cocok) {
    return {
      ok: false,
      pesan: "Format tenggat tidak valid. Lengkapi tanggal dan jam (WIB).",
    };
  }

  const tahun = Number(cocok[1]);
  const bulan = Number(cocok[2]);
  const hari = Number(cocok[3]);
  const jam = Number(cocok[4]);
  const menit = Number(cocok[5]);

  if (
    tahun < 2020 ||
    tahun > 2100 ||
    bulan < 1 ||
    bulan > 12 ||
    hari < 1 ||
    hari > 31 ||
    jam < 0 ||
    jam > 23 ||
    menit < 0 ||
    menit > 59
  ) {
    return { ok: false, pesan: "Tanggal atau jam tenggat tidak valid." };
  }

  const msWibSebagaiUtc = Date.UTC(tahun, bulan - 1, hari, jam, menit, 0, 0);
  const cek = new Date(msWibSebagaiUtc);
  if (
    cek.getUTCFullYear() !== tahun ||
    cek.getUTCMonth() !== bulan - 1 ||
    cek.getUTCDate() !== hari ||
    cek.getUTCHours() !== jam ||
    cek.getUTCMinutes() !== menit
  ) {
    return {
      ok: false,
      pesan: "Tanggal tenggat tidak ada di kalender.",
    };
  }

  // WIB = UTC+7 → waktu UTC = waktu dinding WIB dikurangi 7 jam.
  return { ok: true, tanggal: new Date(msWibSebagaiUtc - OFFSET_WIB_MS) };
}

export function validasiTenggatTugas(tenggat: Date, now: Date): string | null {
  if (tenggat.getTime() <= now.getTime()) {
    return "Tenggat harus setelah waktu sekarang.";
  }
  return null;
}

/** id_tugas baru: B0001, B0002, ... */
export function idTugasBaruDariNomor(nomor: number | string): string {
  return `B${String(nomor).padStart(4, "0")}`;
}
