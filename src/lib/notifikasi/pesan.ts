import "server-only";

import { formatSisaWaktu } from "@/lib/status-tugas";
import { formatTanggalJam } from "@/lib/waktu";

export type DataTeksPengingat = {
  kodeMk: string;
  namaMk: string;
  judul: string;
  tenggat: Date;
};

/**
 * Isi teks pengingat (tanpa judul jenis) untuk kanal teks seperti Telegram.
 * Memuat nama tugas, mata kuliah, tenggat (WIB), dan sisa waktu as-of `now`.
 */
export function susunTeksPengingat(data: DataTeksPengingat, now: Date): string {
  const sisa = formatSisaWaktu(data.tenggat.getTime() - now.getTime());
  return [
    `${data.judul} (${data.kodeMk} · ${data.namaMk})`,
    `Tenggat: ${formatTanggalJam(data.tenggat)} · sisa ${sisa}.`,
  ].join("\n");
}
