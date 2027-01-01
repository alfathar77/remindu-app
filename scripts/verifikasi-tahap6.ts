/**
 * Jalankan verifikasi Tahap 6 secara mandiri (read-only):
 * npm run db:verifikasi-tahap6
 */
import { neon } from "@neondatabase/serverless";

import { muatDatabaseUrl } from "./lib/env";
import { verifikasiTahap6 } from "./lib/verifikasi-tahap6";

const sql = neon(muatDatabaseUrl());

async function main() {
  const laporan = await verifikasiTahap6(sql);
  for (const baris of laporan.baris) {
    console.log(baris);
  }
  console.log(
    laporan.ok
      ? "\nVerifikasi Tahap 6 LULUS."
      : "\nVerifikasi Tahap 6 GAGAL — periksa baris [GAGAL] di atas.",
  );
  if (!laporan.ok) process.exit(1);
}

main().catch((error: unknown) => {
  console.error(
    "Verifikasi tidak bisa dijalankan:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
