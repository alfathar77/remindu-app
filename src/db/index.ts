import "server-only";

import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";

import * as schema from "./schema";

export type AppDb = NeonHttpDatabase<typeof schema>;

/** True bila DATABASE_URL terisi (tidak membuka koneksi). */
export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

let koneksi: AppDb | null = null;

/**
 * Koneksi Drizzle (driver Neon HTTP, hanya di server).
 * Dibuat malas (lazy) supaya build tidak butuh DATABASE_URL dan pesan error jelas
 * bila env belum diisi.
 */
export function getDb(): AppDb {
  if (koneksi) return koneksi;

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL belum diatur. Isi di .env.local (lokal) atau Environment Variables (Vercel).",
    );
  }

  koneksi = drizzle(neon(url), { schema });
  return koneksi;
}
