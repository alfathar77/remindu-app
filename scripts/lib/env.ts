import { config } from "dotenv";

/**
 * Muat `.env.local` lalu kembalikan DATABASE_URL.
 * Kredensial tidak pernah dicetak; skrip berhenti bila env kosong.
 */
export function muatDatabaseUrl(): string {
  config({ path: ".env.local", quiet: true });

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error(
      "DATABASE_URL belum diisi di remindu-app/.env.local. Skrip dihentikan.",
    );
    process.exit(1);
  }

  return url;
}
