import type { JenisPengingat } from "../jenis";

/** DTO pesan pengingat yang siap dikirim lewat kanal apa pun. */
export type PesanNotifikasi = {
  idNotifikasi: string;
  idPenugasan: string;
  jenis: JenisPengingat;
  idMahasiswa: string;
  judulTugas: string;
  namaMataKuliah: string;
  tenggat: Date;
  teks: string;
};

export type PenerimaKanal = {
  idMahasiswa: string;
  /** chat_id Telegram penerima; null bila belum ditautkan. */
  chatIdTelegram?: string | null;
};

export type HasilKirim =
  | { status: "terkirim"; idPesanKanal?: string }
  | { status: "dilewati"; alasan: string }
  | { status: "gagal"; galat: string; bisaDiulang: boolean };

export interface KanalNotifikasi {
  nama: "dalam_aplikasi" | "telegram";
  kirim(pesan: PesanNotifikasi, penerima: PenerimaKanal): Promise<HasilKirim>;
}
