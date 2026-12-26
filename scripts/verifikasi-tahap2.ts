/**
 * Jalankan verifikasi Tahap 2 + Tahap 6 secara mandiri (read-only):
 * npm run db:verifikasi
 */
import { neon } from "@neondatabase/serverless";

import { muatDatabaseUrl } from "./lib/env";
import { verifikasiTahap2 } from "./lib/verifikasi";
import { verifikasiTahap6 } from "./lib/verifikasi-tahap6";

const sql = neon(muatDatabaseUrl());

async function main() {
  const laporan2 = await verifikasiTahap2(sql);
  console.log("Verifikasi Tahap 2:");
  for (const baris of laporan2.baris) {
    console.log(baris);
  }

  const laporan6 = await verifikasiTahap6(sql);
  console.log("\nVerifikasi Tahap 6:");
  for (const baris of laporan6.baris) {
    console.log(baris);
  }

  const ok = laporan2.ok && laporan6.ok;
  console.log(
    ok
      ? "\nVerifikasi Tahap 2 & Tahap 6 LULUS."
      : "\nVerifikasi GAGAL — periksa baris [GAGAL] di atas.",
  );
  if (!ok) process.exit(1);
}

main().catch((error: unknown) => {
  console.error(
    "Verifikasi tidak bisa dijalankan:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
