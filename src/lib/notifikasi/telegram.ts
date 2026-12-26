import "server-only";

import { randomBytes } from "node:crypto";

import { and, eq, gt, isNull, lte, ne } from "drizzle-orm";

import { getDb } from "@/db";
import { telegramKodeTautan, telegramMahasiswa } from "@/db/schema";

/**
 * Data Access Layer tautan akun mahasiswa ↔ Telegram (server-only).
 *
 * - `chat_id` hanya disimpan/dipakai di server; fungsi baca untuk UI tidak
 *   pernah mengembalikannya.
 * - Semua waktu memakai `now` dari `getNow()` pemanggil (konsisten `APP_NOW`).
 * - Kode tautan sekali pakai berlaku 15 menit dan diklaim secara atomik.
 */

export const DURASI_KODE_TAUTAN_MS = 15 * 60 * 1000;
export const PANJANG_KODE_TAUTAN = 10;

// 32 karakter tanpa huruf/angka yang mudah tertukar (0/O, 1/I/L).
const ALFABET_KODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function buatKodeAcak(): string {
  const bytes = randomBytes(PANJANG_KODE_TAUTAN);
  let hasil = "";
  for (const nilai of bytes) {
    // 256 habis dibagi 32 → tidak ada bias modulo.
    hasil += ALFABET_KODE[nilai % ALFABET_KODE.length];
  }
  return hasil;
}

/** Rapikan kode dari input pengguna/Telegram: tanpa spasi, huruf besar. */
export function normalkanKodeTautan(nilai: string): string {
  return nilai.trim().toUpperCase();
}

export function kodeTautanValid(nilai: string): boolean {
  return /^[A-Z0-9]{6,32}$/.test(nilai);
}

export type TautanTelegramPublik = {
  tertaut: boolean;
  /** Username Telegram (bila ada); tidak pernah berisi chat_id. */
  namaPengguna: string | null;
  tertautPada: Date | null;
};

/** Status tautan untuk ditampilkan di halaman Profil (tanpa chat_id). */
export async function ambilTautanTelegram(
  idMahasiswa: string,
): Promise<TautanTelegramPublik> {
  const db = getDb();
  const baris = await db
    .select({
      aktif: telegramMahasiswa.aktif,
      namaPengguna: telegramMahasiswa.namaPengguna,
      tertautPada: telegramMahasiswa.tertautPada,
    })
    .from(telegramMahasiswa)
    .where(eq(telegramMahasiswa.idMahasiswa, idMahasiswa))
    .limit(1);

  const data = baris[0];
  if (!data || !data.aktif) {
    return { tertaut: false, namaPengguna: null, tertautPada: null };
  }
  return {
    tertaut: true,
    namaPengguna: data.namaPengguna,
    tertautPada: data.tertautPada,
  };
}

export type KodeTautanBaru = {
  kode: string;
  kedaluwarsaPada: Date;
};

/** Buat kode tautan sekali pakai yang berlaku 15 menit sejak `now`. */
export async function buatKodeTautanTelegram(
  idMahasiswa: string,
  now: Date,
): Promise<KodeTautanBaru> {
  const db = getDb();
  const kedaluwarsaPada = new Date(now.getTime() + DURASI_KODE_TAUTAN_MS);

  for (let percobaan = 0; percobaan < 5; percobaan += 1) {
    const kode = buatKodeAcak();
    const baris = await db
      .insert(telegramKodeTautan)
      .values({
        kode,
        idMahasiswa,
        dibuatPada: now,
        kedaluwarsaPada,
        dipakaiPada: null,
      })
      .onConflictDoNothing({ target: telegramKodeTautan.kode })
      .returning({ kode: telegramKodeTautan.kode });

    if (baris[0]) {
      return { kode: baris[0].kode, kedaluwarsaPada };
    }
  }

  throw new Error("Gagal membuat kode tautan unik.");
}

/**
 * Klaim kode secara atomik: hanya berhasil bila belum dipakai, sudah dibuat,
 * dan belum kedaluwarsa as-of `now`. Mengembalikan id mahasiswa atau null.
 */
export async function klaimKodeTautan(
  kode: string,
  now: Date,
): Promise<string | null> {
  const db = getDb();
  const baris = await db
    .update(telegramKodeTautan)
    .set({ dipakaiPada: now })
    .where(
      and(
        eq(telegramKodeTautan.kode, kode),
        isNull(telegramKodeTautan.dipakaiPada),
        lte(telegramKodeTautan.dibuatPada, now),
        gt(telegramKodeTautan.kedaluwarsaPada, now),
      ),
    )
    .returning({ idMahasiswa: telegramKodeTautan.idMahasiswa });

  return baris[0]?.idMahasiswa ?? null;
}

/**
 * Simpan tautan chat ke mahasiswa. Satu chat hanya untuk satu mahasiswa:
 * tautan lama milik chat yang sama (mahasiswa lain) diganti, dan bila mahasiswa
 * ini sudah punya tautan ke chat lain, barisnya diperbarui.
 *
 * `db.batch` driver Neon HTTP berjalan sebagai satu transaksi berurutan
 * (DELETE lalu INSERT ... ON CONFLICT), sehingga tidak ada pelanggaran unik
 * `chat_id` di tengah jalan.
 */
export async function tautkanChatTelegram(
  idMahasiswa: string,
  chatId: string,
  namaPengguna: string | null,
  now: Date,
): Promise<void> {
  const db = getDb();
  await db.batch([
    db
      .delete(telegramMahasiswa)
      .where(
        and(
          eq(telegramMahasiswa.chatId, chatId),
          ne(telegramMahasiswa.idMahasiswa, idMahasiswa),
        ),
      ),
    db
      .insert(telegramMahasiswa)
      .values({
        idMahasiswa,
        chatId,
        namaPengguna,
        aktif: true,
        tertautPada: now,
      })
      .onConflictDoUpdate({
        target: telegramMahasiswa.idMahasiswa,
        set: {
          chatId,
          namaPengguna,
          aktif: true,
          tertautPada: now,
        },
      }),
  ]);
}

/** Putuskan tautan Telegram milik mahasiswa. True bila ada tautan dihapus. */
export async function putuskanTautanTelegram(
  idMahasiswa: string,
): Promise<boolean> {
  const db = getDb();
  const baris = await db
    .delete(telegramMahasiswa)
    .where(eq(telegramMahasiswa.idMahasiswa, idMahasiswa))
    .returning({ idMahasiswa: telegramMahasiswa.idMahasiswa });
  return baris.length > 0;
}

/** Username bot dari env (opsional), sudah divalidasi untuk URL t.me. */
export function ambilUsernameBotTelegram(): string | null {
  const mentah = process.env.TELEGRAM_BOT_USERNAME?.trim().replace(/^@/, "");
  if (!mentah || !/^[A-Za-z0-9_]{3,64}$/.test(mentah)) return null;
  return mentah;
}

export function buatUrlDeepLinkTelegram(
  usernameBot: string,
  kode: string,
): string {
  return `https://t.me/${encodeURIComponent(usernameBot)}?start=${encodeURIComponent(kode)}`;
}
