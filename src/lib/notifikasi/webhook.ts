import "server-only";

import { kirimBalasanTelegram } from "./kanal/telegram";
import {
  klaimKodeTautan,
  kodeTautanValid,
  normalkanKodeTautan,
  tautkanChatTelegram,
} from "./telegram";

/**
 * Pemroses update webhook Telegram (server-only).
 *
 * Alur `/start <kode>` di chat pribadi:
 * 1. Klaim kode sekali pakai secara atomik (belum dipakai & belum kedaluwarsa
 *    as-of `now`).
 * 2. Simpan tautan chat_id ke `remindu.telegram_mahasiswa`.
 * 3. Balas konfirmasi lewat Bot API.
 *
 * Kegagalan membalas tidak membatalkan tautan yang sudah tersimpan. Teks balasan
 * selalu statis (tanpa data pengguna) sehingga aman sebagai HTML Telegram.
 */

const TEKS_INSTRUKSI =
  "Untuk menautkan akun, buat kode tautan di halaman <b>Profil</b> RemindU, " +
  "lalu kirim perintah <code>/start &lt;KODE&gt;</code> ke bot ini.";
const TEKS_KODE_TIDAK_VALID =
  "<b>Kode tautan tidak valid.</b> Kode mungkin sudah dipakai atau kedaluwarsa " +
  "(berlaku 15 menit). Buat kode baru di halaman Profil RemindU.";
const TEKS_BERHASIL =
  "<b>Berhasil!</b> Akun RemindU Anda sudah tertaut ke chat ini. " +
  "Pengingat tugas H-3 dan H-1 akan dikirim ke sini.";

const POLA_START = /^\/start(?:@[A-Za-z0-9_]+)?(?:\s+(\S+))?\s*$/i;
const POLA_ID_CHAT = /^\d{1,20}$/;
const POLA_USERNAME = /^[A-Za-z0-9_]{1,64}$/;

type PesanTelegram = {
  chat?: { id?: unknown; type?: unknown };
  from?: { username?: unknown };
  text?: unknown;
};

function ambilPesan(payload: unknown): PesanTelegram | null {
  if (typeof payload !== "object" || payload === null) return null;
  const pesan = (payload as { message?: unknown }).message;
  if (typeof pesan !== "object" || pesan === null) return null;
  return pesan as PesanTelegram;
}

function ambilChatIdPribadi(pesan: PesanTelegram): string | null {
  const chat = pesan.chat;
  if (!chat || chat.type !== "private") return null;

  const mentah = chat.id;
  const teks =
    typeof mentah === "number" && Number.isSafeInteger(mentah)
      ? String(mentah)
      : typeof mentah === "string"
        ? mentah.trim()
        : "";
  if (!teks || !POLA_ID_CHAT.test(teks) || teks.startsWith("0")) return null;
  return teks;
}

function ambilNamaPengguna(pesan: PesanTelegram): string | null {
  const mentah = pesan.from?.username;
  if (typeof mentah !== "string") return null;
  const bersih = mentah.trim().replace(/^@/, "");
  return POLA_USERNAME.test(bersih) ? bersih : null;
}

async function balas(chatId: string, teksHtml: string): Promise<void> {
  try {
    await kirimBalasanTelegram(chatId, teksHtml);
  } catch {
    // Balasan gagal tidak boleh membatalkan tautan yang sudah tersimpan.
  }
}

export async function prosesUpdateTelegram(
  payload: unknown,
  now: Date,
): Promise<void> {
  const pesan = ambilPesan(payload);
  if (!pesan) return;

  const chatId = ambilChatIdPribadi(pesan);
  if (!chatId) return;

  const teks = typeof pesan.text === "string" ? pesan.text.trim() : "";
  if (!teks || !/^\/start(?:\s|@|$)/i.test(teks)) return;

  const cocok = POLA_START.exec(teks);
  if (!cocok) {
    await balas(chatId, TEKS_INSTRUKSI);
    return;
  }

  const kodeMentah = cocok[1];
  if (!kodeMentah) {
    await balas(chatId, TEKS_INSTRUKSI);
    return;
  }

  const kode = normalkanKodeTautan(kodeMentah);
  if (!kodeTautanValid(kode)) {
    await balas(chatId, TEKS_KODE_TIDAK_VALID);
    return;
  }

  const idMahasiswa = await klaimKodeTautan(kode, now);
  if (!idMahasiswa) {
    await balas(chatId, TEKS_KODE_TIDAK_VALID);
    return;
  }

  await tautkanChatTelegram(
    idMahasiswa,
    chatId,
    ambilNamaPengguna(pesan),
    now,
  );
  await balas(chatId, TEKS_BERHASIL);
}
