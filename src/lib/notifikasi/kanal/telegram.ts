import "server-only";

import { LABEL_JENIS_PENGINGAT } from "../jenis";
import type {
  HasilKirim,
  KanalNotifikasi,
  PenerimaKanal,
  PesanNotifikasi,
} from "./tipe";

const BASIS_URL_BAWAAN = "https://api.telegram.org";
const BATAS_WAKTU_BAWAAN_MS = 10_000;
const PANJANG_GALAT_MAKS = 500;

/** Escape teks dinamis untuk parse_mode "HTML" Telegram Bot API. */
export function escapeHtml(teks: string): string {
  return teks
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

/** Susun isi pesan HTML Telegram; judul & isi dinamis selalu di-escape. */
export function susunPesanTelegram(pesan: PesanNotifikasi): string {
  const label = LABEL_JENIS_PENGINGAT[pesan.jenis];
  return `<b>Pengingat ${label} RemindU</b>\n${escapeHtml(pesan.teks)}`;
}

export type OpsiKanalTelegram = {
  ambilToken?: () => string;
  fetchImpl?: typeof fetch;
  apiBaseUrl?: string;
  batasWaktuMs?: number;
};

function samarkanToken(teks: string, token: string): string {
  if (!token) return teks;
  return teks.split(token).join("[disembunyikan]");
}

async function kirimTeksHtmlTelegram(
  chatId: string,
  teksHtml: string,
  opsi: OpsiKanalTelegram = {},
): Promise<HasilKirim> {
  const ambilToken =
    opsi.ambilToken ?? (() => process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "");
  const token = ambilToken();
  if (!token) {
    return {
      status: "dilewati",
      alasan: "Belum dikonfigurasi: TELEGRAM_BOT_TOKEN kosong.",
    };
  }

  const tujuan = chatId.trim();
  if (!tujuan) {
    return { status: "dilewati", alasan: "Telegram belum ditautkan." };
  }

  const dasarMentah =
    opsi.apiBaseUrl ?? process.env.TELEGRAM_API_BASE_URL ?? "";
  const dasar = (dasarMentah.trim() || BASIS_URL_BAWAAN).replace(/\/+$/, "");
  const fetchImpl = opsi.fetchImpl ?? fetch;
  const batasWaktuMs = opsi.batasWaktuMs ?? BATAS_WAKTU_BAWAAN_MS;

  let respons: Response;
  try {
    respons = await fetchImpl(`${dasar}/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        chat_id: tujuan,
        text: teksHtml,
        parse_mode: "HTML",
      }),
      signal: AbortSignal.timeout(batasWaktuMs),
    });
  } catch (error) {
    const pesan =
      error instanceof Error ? error.message : "kesalahan jaringan";
    return {
      status: "gagal",
      galat: `Gagal menghubungi Telegram: ${samarkanToken(pesan, token)}`.slice(
        0,
        PANJANG_GALAT_MAKS,
      ),
      bisaDiulang: true,
    };
  }

  let data: unknown = null;
  try {
    data = await respons.json();
  } catch {
    data = null;
  }

  const objek =
    data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  const hasilObjek =
    objek.result && typeof objek.result === "object"
      ? (objek.result as Record<string, unknown>)
      : null;

  if (respons.ok && objek.ok === true) {
    const idPesan = hasilObjek?.message_id;
    return {
      status: "terkirim",
      idPesanKanal:
        typeof idPesan === "number" || typeof idPesan === "string"
          ? String(idPesan)
          : undefined,
    };
  }

  const deskripsi =
    typeof objek.description === "string" && objek.description.trim()
      ? objek.description
      : `HTTP ${respons.status}`;
  const bisaDiulang = respons.status === 429 || respons.status >= 500;
  return {
    status: "gagal",
    galat: `Telegram menolak pesan (HTTP ${respons.status}): ${samarkanToken(
      deskripsi,
      token,
    )}`.slice(0, PANJANG_GALAT_MAKS),
    bisaDiulang,
  };
}

export function buatKanalTelegram(
  opsi: OpsiKanalTelegram = {},
): KanalNotifikasi {
  return {
    nama: "telegram",
    async kirim(pesan, penerima: PenerimaKanal) {
      return kirimTeksHtmlTelegram(
        penerima.chatIdTelegram ?? "",
        susunPesanTelegram(pesan),
        opsi,
      );
    },
  };
}

/** Kanal Telegram dengan konfigurasi dari environment server. */
export const kanalTelegram: KanalNotifikasi = buatKanalTelegram();

/**
 * Kirim balasan teks HTML (sudah aman/ter-escape) untuk webhook Telegram.
 * Token dibaca dari environment; tidak pernah dikembalikan ke pemanggil.
 */
export async function kirimBalasanTelegram(
  chatId: string,
  teksHtml: string,
): Promise<HasilKirim> {
  return kirimTeksHtmlTelegram(chatId, teksHtml);
}
