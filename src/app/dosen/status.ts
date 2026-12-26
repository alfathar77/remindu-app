export type StatusTerbitkan = {
  pesanError: string | null;
};

export const STATUS_TERBITKAN_AWAL: StatusTerbitkan = {
  pesanError: null,
};

/** Ringkasan satu siklus pengingat yang dipicu manual dari ruang dosen. */
export type RingkasanPicuPengingat = {
  /** Waktu acuan siklus yang sudah diformat WIB, mis. "15 Okt 2026, 08.00 WIB". */
  waktuTeks: string;
  h3Baru: number;
  h1Baru: number;
  totalNotifikasiBaru: number;
  telegramDiantrikan: number;
  telegramDiproses: number;
  telegramTerkirim: number;
  telegramGagal: number;
  telegramDilewati: number;
};

export type StatusPicuPengingat = {
  pesanError: string | null;
  ringkasan: RingkasanPicuPengingat | null;
};

export const STATUS_PICU_PENGINGAT_AWAL: StatusPicuPengingat = {
  pesanError: null,
  ringkasan: null,
};
