/**
 * Seed akun dosen demo + pemetaan kelas yang diampu (Tahap 6) — idempoten.
 *
 * Yang diisi (hanya tabel Tahap 6; tabel asli & data Tahap 2 tidak disentuh):
 *   - remindu.dosen         3 baris  (D001–D003; sandi bcrypt sama dengan akun demo)
 *   - remindu.dosen_kelas  12 baris  (tiap dosen mengampu 4 kelas paralel bidangnya)
 *
 * Jalankan: npm run db:seed-dosen   (setelah npm run db:migrasi)
 */
import { neon } from "@neondatabase/serverless";
import { compareSync, hashSync } from "bcryptjs";

import {
  buatDaftarDosenKelas,
  DAFTAR_DOSEN_DEMO,
  PASSWORD_DEMO,
  type DosenKelasSeed,
  type DosenSeed,
  type KelasRow,
} from "./lib/dummy";
import { muatDatabaseUrl } from "./lib/env";

const sql = neon(muatDatabaseUrl());

const BIAYA_BCRYPT = 10;

const SQL_DOSEN = `
  insert into remindu.dosen (id_dosen, nama, email, kata_sandi_hash)
  select id_dosen, nama, email, kata_sandi_hash
  from jsonb_to_recordset($1::jsonb) as x(
    id_dosen text, nama text, email text, kata_sandi_hash text
  )
  on conflict (id_dosen) do update set
    nama  = excluded.nama,
    email = excluded.email
`;

const SQL_DOSEN_KELAS = `
  insert into remindu.dosen_kelas (id_dosen, id_kelas)
  select id_dosen, id_kelas
  from jsonb_to_recordset($1::jsonb) as x(id_dosen text, id_kelas text)
  on conflict (id_dosen, id_kelas) do nothing
`;

type DosenTersimpan = {
  id_dosen: string;
  kata_sandi_hash: string;
};

async function main() {
  // 1. Pastikan tabel Tahap 6 sudah dimigrasikan.
  const [kesiapan] = (await sql`
    select
      to_regclass('remindu.dosen') is not null as dosen,
      to_regclass('remindu.dosen_kelas') is not null as dosen_kelas
  `) as unknown as [{ dosen: boolean; dosen_kelas: boolean }];

  if (!kesiapan.dosen || !kesiapan.dosen_kelas) {
    throw new Error(
      "Tabel Tahap 6 belum tersedia. Jalankan `npm run db:migrasi` terlebih dahulu.",
    );
  }

  // 2. Baca kelas (hanya SELECT) dan hash dosen yang sudah tersimpan.
  const kelas = (await sql`
    select id_kelas, bidang, kelas from remindu.kelas order by id_kelas
  `) as unknown as KelasRow[];
  const dosenTersimpan = (await sql`
    select id_dosen, kata_sandi_hash from remindu.dosen
  `) as unknown as DosenTersimpan[];

  if (kelas.length !== 12) {
    throw new Error(`Jumlah kelas ${kelas.length}, harapan 12. Seed dibatalkan.`);
  }

  const daftarDosenKelas = buatDaftarDosenKelas(kelas);
  if (daftarDosenKelas.length !== 12) {
    throw new Error(
      `Jumlah pemetaan dosen_kelas ${daftarDosenKelas.length}, harapan 12. Seed dibatalkan.`,
    );
  }

  // 3. Hash sandi hanya untuk dosen baru / yang hash-nya tidak cocok sandi demo.
  const hashTersimpan = new Map(
    dosenTersimpan.map((d) => [d.id_dosen, d.kata_sandi_hash]),
  );
  const perluHash = DAFTAR_DOSEN_DEMO.filter((d) => {
    const hash = hashTersimpan.get(d.id_dosen);
    try {
      return !hash || !compareSync(PASSWORD_DEMO, hash);
    } catch {
      return true;
    }
  });
  if (perluHash.length > 0) {
    console.log(
      `Membuat hash bcrypt untuk ${perluHash.length} akun dosen...`,
    );
  }
  const hashBaru = new Map<string, string>();
  for (const d of perluHash) {
    hashBaru.set(d.id_dosen, hashSync(PASSWORD_DEMO, BIAYA_BCRYPT));
  }

  const payloadDosen = DAFTAR_DOSEN_DEMO.map((d: DosenSeed) => ({
    id_dosen: d.id_dosen,
    nama: d.nama,
    email: d.email,
    kata_sandi_hash: hashBaru.get(d.id_dosen) ?? hashTersimpan.get(d.id_dosen)!,
  }));

  // 4. Tulis dalam SATU transaksi.
  console.log("Menulis akun dosen demo & pemetaan kelas (satu transaksi)...");
  await sql.transaction((txn) => [
    txn.query(SQL_DOSEN, [JSON.stringify(payloadDosen)]),
    txn.query(SQL_DOSEN_KELAS, [JSON.stringify(daftarDosenKelas)]),
  ]);

  // 5. Ringkasan.
  console.log("\nRingkasan data dosen demo:");
  console.log(`  dosen       : ${payloadDosen.length}`);
  console.log(`  dosen_kelas : ${daftarDosenKelas.length} (baru di-hash: ${perluHash.length})`);
  for (const d of DAFTAR_DOSEN_DEMO) {
    const jumlahKelas = (daftarDosenKelas as DosenKelasSeed[]).filter(
      (dk) => dk.id_dosen === d.id_dosen,
    ).length;
    console.log(
      `  ${d.id_dosen}  ${d.email.padEnd(28)} ${d.nama} — ${d.bidang} (${jumlahKelas} kelas)`,
    );
  }
  console.log("\nSeed dosen selesai dan idempoten (aman dijalankan ulang).");
}

main().catch((error: unknown) => {
  console.error(
    "Seed dosen gagal (transaksi dibatalkan):",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
