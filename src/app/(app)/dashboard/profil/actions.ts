"use server";

import { revalidatePath } from "next/cache";

import type {
  StatusBuatKode,
  StatusPutusTautan,
} from "@/app/(app)/dashboard/profil/status";
import { wajibMahasiswa } from "@/lib/auth";
import { pesanErrorAman } from "@/lib/errors";
import {
  ambilUsernameBotTelegram,
  buatKodeTautanTelegram,
  buatUrlDeepLinkTelegram,
  putuskanTautanTelegram,
} from "@/lib/notifikasi/telegram";
import { formatTanggalJam, getNow } from "@/lib/waktu";

/**
 * Server Action halaman Profil: buat kode tautan Telegram sekali pakai.
 * Hanya untuk mahasiswa yang login; kode & tautan bot dikembalikan ke form.
 */
export async function buatKodeTautan(): Promise<StatusBuatKode> {
  const mahasiswa = await wajibMahasiswa();

  try {
    const now = getNow();
    const hasil = await buatKodeTautanTelegram(mahasiswa.idMahasiswa, now);
    const usernameBot = ambilUsernameBotTelegram();
    return {
      pesanError: null,
      kode: hasil.kode,
      kedaluwarsaTeks: formatTanggalJam(hasil.kedaluwarsaPada),
      urlDeepLink: usernameBot
        ? buatUrlDeepLinkTelegram(usernameBot, hasil.kode)
        : null,
      usernameBot,
    };
  } catch (error) {
    console.error(
      "[profil] Gagal membuat kode tautan Telegram:",
      pesanErrorAman(error, "kesalahan server"),
    );
    return {
      pesanError:
        "Gagal membuat kode tautan. Coba lagi beberapa saat lagi.",
      kode: null,
      kedaluwarsaTeks: null,
      urlDeepLink: null,
      usernameBot: ambilUsernameBotTelegram(),
    };
  }
}

/** Server Action halaman Profil: putuskan tautan Telegram mahasiswa login. */
export async function putuskanTautan(): Promise<StatusPutusTautan> {
  const mahasiswa = await wajibMahasiswa();

  try {
    const dihapus = await putuskanTautanTelegram(mahasiswa.idMahasiswa);
    revalidatePath("/dashboard/profil");
    return {
      pesanError: null,
      pesanSukses: dihapus
        ? "Tautan Telegram berhasil diputus."
        : "Akun ini memang belum tertaut ke Telegram.",
    };
  } catch (error) {
    console.error(
      "[profil] Gagal memutus tautan Telegram:",
      pesanErrorAman(error, "kesalahan server"),
    );
    return {
      pesanError:
        "Gagal memutus tautan Telegram. Coba lagi beberapa saat lagi.",
      pesanSukses: null,
    };
  }
}
