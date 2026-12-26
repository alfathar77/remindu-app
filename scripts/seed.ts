/**
 * Seed data DUMMY Tahap 2 — aman diulang (idempoten).
 *
 * Yang diisi (hanya ke tabel tambahan; 6 tabel asli tidak disentuh):
 *   - remindu.mata_kuliah            48 baris  (4 per kelas)
 *   - remindu.mahasiswa             252 baris  (21 per kelas; sandi bcrypt)
 *   - remindu.tugas_detail          233 baris  (judul + mata kuliah setiap tugas)
 *   - remindu.penugasan_mahasiswa  4.830 baris (penugasan reguler -> mahasiswa)
 *
 * Jalankan: npm run db:seed   (setelah npm run db:migrasi)
 */
import { neon } from "@neondatabase/serverless";
import { hashSync } from "bcryptjs";

import {
  buatDaftarMahasiswa,
  buatDaftarMataKuliah,
  buatDaftarPenugasanMahasiswa,
  buatDaftarTugasDetail,
  PASSWORD_DEMO,
  penugasanTahap2,
  tugasTahap2,
  type KelasRow,
  type PenugasanRow,
  type TugasRow,
} from "./lib/dummy";
import { muatDatabaseUrl } from "./lib/env";
import { verifikasiTahap2 } from "./lib/verifikasi";

const sql = neon(muatDatabaseUrl());

const UKURAN_POTONGAN_PETA = 800;
const BIAYA_BCRYPT = 10;

// Upsert = insert bila belum ada, perbarui kolom non-rahasia bila sudah ada.
// Dengan begitu seed aman diulang dan hash sandi yang sudah dibuat tidak berubah.
const SQL_MATA_KULIAH = `
  insert into remindu.mata_kuliah (id_mk, id_kelas, kode_mk, nama_mk, sks)
  select id_mk, id_kelas, kode_mk, nama_mk, sks
  from jsonb_to_recordset($1::jsonb) as x(
    id_mk text, id_kelas text, kode_mk text, nama_mk text, sks integer
  )
  on conflict (id_mk) do update set
    id_kelas = excluded.id_kelas,
    kode_mk  = excluded.kode_mk,
    nama_mk  = excluded.nama_mk,
    sks      = excluded.sks
`;

const SQL_MAHASISWA = `
  insert into remindu.mahasiswa (id_mahasiswa, id_kelas, nama, email, kata_sandi_hash)
  select id_mahasiswa, id_kelas, nama, email, kata_sandi_hash
  from jsonb_to_recordset($1::jsonb) as x(
    id_mahasiswa text, id_kelas text, nama text, email text, kata_sandi_hash text
  )
  on conflict (id_mahasiswa) do update set
    id_kelas = excluded.id_kelas,
    nama     = excluded.nama,
    email    = excluded.email
`;

const SQL_TUGAS_DETAIL = `
  insert into remindu.tugas_detail (id_tugas, id_mk, judul)
  select id_tugas, id_mk, judul
  from jsonb_to_recordset($1::jsonb) as x(
    id_tugas text, id_mk text, judul text
  )
  on conflict (id_tugas) do update set
    id_mk = excluded.id_mk,
    judul = excluded.judul
`;

const SQL_PENUGASAN_MAHASISWA = `
  insert into remindu.penugasan_mahasiswa (id_penugasan, id_mahasiswa, id_tugas)
  select id_penugasan, id_mahasiswa, id_tugas
  from jsonb_to_recordset($1::jsonb) as x(
    id_penugasan text, id_mahasiswa text, id_tugas text
  )
  on conflict (id_penugasan) do update set
    id_mahasiswa = excluded.id_mahasiswa,
    id_tugas     = excluded.id_tugas
`;

type MahasiswaTersimpan = { id_mahasiswa: string; kata_sandi_hash: string };

async function main() {
  // 1. Pastikan tabel Tahap 2 sudah dimigrasikan.
  const [kesiapan] = (await sql`
    select
      to_regclass('remindu.mata_kuliah') is not null as mata_kuliah,
      to_regclass('remindu.mahasiswa') is not null as mahasiswa,
      to_regclass('remindu.tugas_detail') is not null as tugas_detail,
      to_regclass('remindu.penugasan_mahasiswa') is not null as penugasan_mahasiswa
  `) as unknown as [
    {
      mata_kuliah: boolean;
      mahasiswa: boolean;
      tugas_detail: boolean;
      penugasan_mahasiswa: boolean;
    },
  ];

  if (
    !kesiapan.mata_kuliah ||
    !kesiapan.mahasiswa ||
    !kesiapan.tugas_detail ||
    !kesiapan.penugasan_mahasiswa
  ) {
    throw new Error(
      "Tabel Tahap 2 belum lengkap. Jalankan `npm run db:migrasi` terlebih dahulu.",
    );
  }

  // 2. Baca data asli (hanya SELECT).
  const kelas = (await sql`
    select id_kelas, bidang, kelas from remindu.kelas order by id_kelas
  `) as unknown as KelasRow[];
  // Hanya data asli Tahap 2 yang dikelola seed. Tugas/penugasan buatan dosen
  // lewat aplikasi (berawalan B) tidak ikut dihitung, diubah, atau ditimpa.
  const tugasSemua = (await sql`
    select id_tugas, id_kelas, jenis from remindu.tugas order by id_tugas
  `) as unknown as TugasRow[];
  const penugasanSemua = (await sql`
    select id_penugasan, id_tugas from remindu.penugasan order by id_penugasan
  `) as unknown as PenugasanRow[];
  const tugas = tugasSemua.filter((t) => tugasTahap2(t.id_tugas));
  const penugasan = penugasanSemua.filter((p) =>
    penugasanTahap2(p.id_penugasan),
  );
  const mahasiswaTersimpan = (await sql`
    select id_mahasiswa, kata_sandi_hash from remindu.mahasiswa
  `) as unknown as MahasiswaTersimpan[];

  const penugasanReguler = penugasan.filter((p) => /^A\d+$/.test(p.id_penugasan));
  const penugasanUji = penugasan.filter((p) => !/^A\d+$/.test(p.id_penugasan));

  if (kelas.length !== 12) {
    throw new Error(`Jumlah kelas ${kelas.length}, harapan 12. Seed dibatalkan.`);
  }
  if (tugas.length !== 233) {
    throw new Error(`Jumlah tugas ${tugas.length}, harapan 233. Seed dibatalkan.`);
  }
  if (penugasanReguler.length !== 4830 || penugasanUji.length !== 50) {
    throw new Error(
      `Komposisi penugasan tidak sesuai (reguler ${penugasanReguler.length}, uji ${penugasanUji.length}). Seed dibatalkan.`,
    );
  }

  // 3. Bentuk data dummy secara deterministik.
  const daftarMk = buatDaftarMataKuliah(kelas);
  const daftarMhs = buatDaftarMahasiswa(kelas);
  const daftarDetail = buatDaftarTugasDetail(kelas, tugas, daftarMk);
  const daftarPeta = buatDaftarPenugasanMahasiswa(tugas, penugasan, daftarMhs);

  if (
    daftarMk.length !== 48 ||
    daftarMhs.length !== 252 ||
    daftarDetail.length !== 233 ||
    daftarPeta.length !== penugasanReguler.length
  ) {
    throw new Error(
      `Jumlah data dummy tidak sesuai: mk=${daftarMk.length}, mhs=${daftarMhs.length}, detail=${daftarDetail.length}, peta=${daftarPeta.length}.`,
    );
  }

  // 4. Hash sandi bcrypt hanya untuk akun baru (akun lama tidak di-hash ulang).
  const hashTersimpan = new Map(
    mahasiswaTersimpan.map((m) => [m.id_mahasiswa, m.kata_sandi_hash]),
  );
  const mhsBaru = daftarMhs.filter((m) => !hashTersimpan.has(m.id_mahasiswa));

  if (mhsBaru.length > 0) {
    console.log(
      `Membuat hash bcrypt untuk ${mhsBaru.length} akun mahasiswa baru (sekali saja, mohon tunggu)...`,
    );
  }

  const hashBaru = new Map<string, string>();
  for (const m of mhsBaru) {
    hashBaru.set(m.id_mahasiswa, hashSync(PASSWORD_DEMO, BIAYA_BCRYPT));
  }

  const payloadMhs = daftarMhs.map((m) => ({
    ...m,
    kata_sandi_hash:
      hashTersimpan.get(m.id_mahasiswa) ?? hashBaru.get(m.id_mahasiswa)!,
  }));

  // 5. Tulis semua tabel tambahan dalam SATU transaksi.
  const potonganPeta: (typeof daftarPeta)[] = [];
  for (let i = 0; i < daftarPeta.length; i += UKURAN_POTONGAN_PETA) {
    potonganPeta.push(daftarPeta.slice(i, i + UKURAN_POTONGAN_PETA));
  }

  console.log("Menulis data dummy ke database (satu transaksi)...");
  await sql.transaction((txn) => [
    txn.query(SQL_MATA_KULIAH, [JSON.stringify(daftarMk)]),
    txn.query(SQL_MAHASISWA, [JSON.stringify(payloadMhs)]),
    txn.query(SQL_TUGAS_DETAIL, [JSON.stringify(daftarDetail)]),
    ...potonganPeta.map((potongan) =>
      txn.query(SQL_PENUGASAN_MAHASISWA, [JSON.stringify(potongan)]),
    ),
  ]);

  // 6. Ringkasan + verifikasi.
  console.log("\nRingkasan data dummy:");
  console.log(`  mata_kuliah          : ${daftarMk.length}`);
  console.log(`  mahasiswa            : ${daftarMhs.length} (baru di-hash: ${mhsBaru.length})`);
  console.log(`  tugas_detail         : ${daftarDetail.length}`);
  console.log(`  penugasan_mahasiswa  : ${daftarPeta.length}`);

  console.log("\nVerifikasi:");
  const laporan = await verifikasiTahap2(sql);
  for (const baris of laporan.baris) {
    console.log(`  ${baris}`);
  }
  if (!laporan.ok) {
    console.error("\nSeed selesai, tetapi verifikasi GAGAL. Periksa baris [GAGAL].");
    process.exit(1);
  }

  console.log("\nContoh akun dummy (semua memakai sandi demo yang sama):");
  for (const idMhs of ["M001", "M085", "M169"]) {
    const m = daftarMhs.find((x) => x.id_mahasiswa === idMhs);
    const k = kelas.find((x) => x.id_kelas === m?.id_kelas);
    if (m && k) {
      console.log(`  ${m.email.padEnd(24)} ${m.nama} — ${k.kelas} (${m.id_mahasiswa})`);
    }
  }
  console.log("\nSeed Tahap 2 selesai dan idempoten (aman dijalankan ulang).");
}

main().catch((error: unknown) => {
  console.error(
    "Seed gagal (transaksi dibatalkan):",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});
