/**
 * Aturan berkas pengumpulan tugas (murni — aman diimpor klien & server).
 *
 * Validasi memakai ekstensi berkas (bukan MIME dari browser yang bisa kosong /
 * tidak konsisten); MIME kanonik ditentukan dari ekstensi dan disimpan ke DB.
 */

export const UKURAN_MAKS_BERKAS_BYTE = 2 * 1024 * 1024;

export type FormatBerkas = {
  ekstensi: string;
  tipe: string;
};

export const FORMAT_BERKAS_PENGUMPULAN: readonly FormatBerkas[] = [
  { ekstensi: "pdf", tipe: "application/pdf" },
  { ekstensi: "doc", tipe: "application/msword" },
  {
    ekstensi: "docx",
    tipe: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  { ekstensi: "ppt", tipe: "application/vnd.ms-powerpoint" },
  {
    ekstensi: "pptx",
    tipe: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  },
  { ekstensi: "xls", tipe: "application/vnd.ms-excel" },
  {
    ekstensi: "xlsx",
    tipe: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  },
  { ekstensi: "txt", tipe: "text/plain" },
  { ekstensi: "zip", tipe: "application/zip" },
  { ekstensi: "png", tipe: "image/png" },
  { ekstensi: "jpg", tipe: "image/jpeg" },
  { ekstensi: "jpeg", tipe: "image/jpeg" },
] as const;

/** Nilai atribut `accept` untuk input berkas: ".pdf,.doc,...". */
export const ATRIBUT_ACCEPT_BERKAS = FORMAT_BERKAS_PENGUMPULAN.map(
  (format) => `.${format.ekstensi}`,
).join(",");

export const DAFTAR_TIPE_BERKAS_DIIZINKAN: readonly string[] = [
  ...new Set(FORMAT_BERKAS_PENGUMPULAN.map((format) => format.tipe)),
];

const POLA_EKSTENSI = /^[a-z0-9]{1,10}$/;

/** Ambil nama dasar berkas (tanpa jalur folder), buang karakter kontrol, rapikan spasi. */
export function bersihkanNamaBerkas(namaMentah: string, maksimal = 180): string {
  const tanpaJalur = namaMentah.split(/[\\/]/).pop() ?? "";
  const bersih = tanpaJalur
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (bersih.length <= maksimal) return bersih;

  const titik = bersih.lastIndexOf(".");
  const ekstensi =
    titik > 0 && bersih.length - titik <= 16 ? bersih.slice(titik) : "";
  const dasar = ekstensi ? bersih.slice(0, titik) : bersih;
  return `${dasar.slice(0, Math.max(1, maksimal - ekstensi.length))}${ekstensi}`;
}

export function ambilEkstensiBerkas(namaBerkas: string): string {
  const nama = bersihkanNamaBerkas(namaBerkas);
  const titik = nama.lastIndexOf(".");
  if (titik <= 0 || titik === nama.length - 1) return "";
  const ekstensi = nama.slice(titik + 1).toLowerCase();
  return POLA_EKSTENSI.test(ekstensi) ? ekstensi : "";
}

export function cariFormatBerkas(namaBerkas: string): FormatBerkas | null {
  const ekstensi = ambilEkstensiBerkas(namaBerkas);
  if (!ekstensi) return null;
  return (
    FORMAT_BERKAS_PENGUMPULAN.find((format) => format.ekstensi === ekstensi) ??
    null
  );
}

function formatAngka(nilai: number): string {
  const dibulatkan = Math.round(nilai * 10) / 10;
  return Number.isInteger(dibulatkan)
    ? String(dibulatkan)
    : dibulatkan.toFixed(1).replace(".", ",");
}

/** Contoh: "512 byte", "1,5 KB", "2 MB". */
export function formatUkuranBerkas(ukuranByte: number): string {
  if (!Number.isFinite(ukuranByte) || ukuranByte <= 0) return "0 byte";
  if (ukuranByte < 1024) return `${Math.round(ukuranByte)} byte`;
  const kb = ukuranByte / 1024;
  if (kb < 1024) return `${formatAngka(kb)} KB`;
  return `${formatAngka(kb / 1024)} MB`;
}

export type BerkasTervalidasi = {
  namaBerkas: string;
  ekstensi: string;
  tipeBerkas: string;
  ukuranByte: number;
};

export type HasilValidasiBerkas =
  | { ok: true; berkas: BerkasTervalidasi }
  | { ok: false; pesan: string };

export const PESAN_FORMAT_TIDAK_DIDUKUNG =
  "Format berkas tidak didukung. Gunakan PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, TXT, ZIP, PNG, atau JPG/JPEG.";

/**
 * Validasi nama, ukuran, dan ekstensi berkas pengumpulan. Dipakai di klien
 * (umpan balik cepat) dan diulang di server (otoritatif).
 */
export function validasiBerkasPengumpulan(masukan: {
  nama: string;
  ukuran: number;
}): HasilValidasiBerkas {
  const namaBerkas = bersihkanNamaBerkas(masukan.nama);
  if (!namaBerkas) {
    return { ok: false, pesan: "Nama berkas tidak valid." };
  }
  if (!Number.isInteger(masukan.ukuran) || masukan.ukuran <= 0) {
    return { ok: false, pesan: "Berkas kosong atau tidak dapat dibaca." };
  }
  if (masukan.ukuran > UKURAN_MAKS_BERKAS_BYTE) {
    return {
      ok: false,
      pesan: `Ukuran berkas ${formatUkuranBerkas(masukan.ukuran)} melebihi batas maksimal 2 MB.`,
    };
  }
  const format = cariFormatBerkas(namaBerkas);
  if (!format) {
    return { ok: false, pesan: PESAN_FORMAT_TIDAK_DIDUKUNG };
  }
  return {
    ok: true,
    berkas: {
      namaBerkas,
      ekstensi: format.ekstensi,
      tipeBerkas: format.tipe,
      ukuranByte: masukan.ukuran,
    },
  };
}
