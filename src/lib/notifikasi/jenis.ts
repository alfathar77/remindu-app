import { MS_SEHARI } from "@/lib/status-tugas";

/**
 * Jenis pengingat otomatis RemindU (tanpa akses database/waktu sistem).
 *
 * Jendela dihitung terhadap selisih waktu absolut `tenggat - now` (setara WIB
 * karena selisih waktu tidak bergantung zona) dan saling eksklusif:
 *  - H3: 24 jam < sisa <= 72 jam ("Mendesak ≤3 hari", di luar kritis)
 *  - H1: 0 < sisa <= 24 jam ("Kritis ≤24 jam")
 * Dengan begitu H3 dan H1 tidak pernah dibuat bersamaan untuk tugas yang sama.
 */
export const DAFTAR_JENIS_PENGINGAT = ["H3", "H1"] as const;
export type JenisPengingat = (typeof DAFTAR_JENIS_PENGINGAT)[number];

export const LABEL_JENIS_PENGINGAT: Record<JenisPengingat, string> = {
  H3: "H-3",
  H1: "H-1",
};

export const BATAS_H1_MS = MS_SEHARI;
export const BATAS_H3_MS = 3 * MS_SEHARI;

export type JendelaPengingat = {
  /** Batas bawah eksklusif (sisa waktu harus lebih besar dari ini). */
  sisaMinMs: number;
  /** Batas atas inklusif (sisa waktu boleh sama dengan ini). */
  sisaMaksMs: number;
};

export const JENDELA_PENGINGAT: Record<JenisPengingat, JendelaPengingat> = {
  H3: { sisaMinMs: BATAS_H1_MS, sisaMaksMs: BATAS_H3_MS },
  H1: { sisaMinMs: 0, sisaMaksMs: BATAS_H1_MS },
};

export function dalamJendelaPengingat(
  jenis: JenisPengingat,
  tenggat: Date,
  now: Date,
): boolean {
  const sisaMs = tenggat.getTime() - now.getTime();
  const jendela = JENDELA_PENGINGAT[jenis];
  return sisaMs > jendela.sisaMinMs && sisaMs <= jendela.sisaMaksMs;
}

/** Jenis pengingat untuk sisa waktu tertentu, atau null bila belum masuk jendela. */
export function jenisUntukSisaWaktu(sisaMs: number): JenisPengingat | null {
  if (sisaMs > 0 && sisaMs <= BATAS_H1_MS) return "H1";
  if (sisaMs > BATAS_H1_MS && sisaMs <= BATAS_H3_MS) return "H3";
  return null;
}

export function sebagaiJenisPengingat(nilai: string): JenisPengingat {
  return nilai === "H3" ? "H3" : "H1";
}
