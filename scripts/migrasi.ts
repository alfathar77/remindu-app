/**
 * Runner migrasi SQL RemindU (additive-only).
 *
 * - Membaca file `migrations/*.sql` berurutan.
 * - Mencatat migrasi yang sudah diterapkan di tabel `remindu.migrasi`
 *   (nama_file + checksum SHA-256) supaya aman dijalankan berulang.
 * - Setiap file dijalankan dalam SATU transaksi bersama pencatatan checksum-nya.
 * - File yang sudah diterapkan tidak boleh diubah; buat file migrasi baru.
 *
 * Jalankan: npm run db:migrasi
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { neon } from "@neondatabase/serverless";

import { muatDatabaseUrl } from "./lib/env";
import { pecahPernyataanSql } from "./lib/sql";

type BarisMigrasi = { nama_file: string; checksum: string };

const sql = neon(muatDatabaseUrl());
const folderMigrasi = join(process.cwd(), "migrations");

async function main() {
  // Tabel pencatatan migrasi (aditif). DDL dijalankan terpisah karena bersifat
  // bootstrap dan idempoten.
  await sql`
    create table if not exists remindu.migrasi (
      nama_file text primary key,
      checksum  text not null
    )
  `;

  const tercatat = (await sql`
    select nama_file, checksum from remindu.migrasi order by nama_file
  `) as unknown as BarisMigrasi[];
  const petaTercatat = new Map(tercatat.map((r) => [r.nama_file, r.checksum]));

  const daftarFile = readdirSync(folderMigrasi)
    .filter((nama) => nama.endsWith(".sql"))
    .sort();

  console.log(`Folder migrasi : ${folderMigrasi}`);
  console.log(
    `File SQL       : ${daftarFile.length} · sudah tercatat: ${petaTercatat.size}`,
  );

  let jumlahDiterapkan = 0;

  for (const namaFile of daftarFile) {
    const isi = readFileSync(join(folderMigrasi, namaFile), "utf8");
    const checksum = createHash("sha256").update(isi).digest("hex");
    const tercatatSebelumnya = petaTercatat.get(namaFile);

    if (tercatatSebelumnya) {
      if (tercatatSebelumnya !== checksum) {
        throw new Error(
          `Migrasi ${namaFile} sudah pernah diterapkan, tetapi isi filenya berubah ` +
            `(checksum berbeda). Jangan ubah file migrasi lama; buat file migrasi baru.`,
        );
      }
      console.log(`- ${namaFile}: sudah diterapkan, dilewati`);
      continue;
    }

    const pernyataan = pecahPernyataanSql(isi);
    if (pernyataan.length === 0) {
      console.log(`- ${namaFile}: tidak berisi pernyataan SQL, dilewati`);
      continue;
    }

    console.log(
      `- ${namaFile}: menerapkan ${pernyataan.length} pernyataan dalam satu transaksi...`,
    );

    await sql.transaction((txn) => [
      ...pernyataan.map((p) => txn.query(p)),
      txn.query(
        "insert into remindu.migrasi (nama_file, checksum) values ($1, $2)",
        [namaFile, checksum],
      ),
    ]);

    console.log(`  berhasil.`);
    jumlahDiterapkan++;
  }

  console.log(
    jumlahDiterapkan === 0
      ? "Tidak ada migrasi baru."
      : `Selesai: ${jumlahDiterapkan} migrasi diterapkan.`,
  );
}

main().catch((error: unknown) => {
  console.error(
    "Migrasi gagal (transaksi dibatalkan):",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
