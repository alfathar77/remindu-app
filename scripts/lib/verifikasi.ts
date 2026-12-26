/**
 * Verifikasi Tahap 2: memastikan tabel tambahan lengkap, konsisten dengan data
 * asli, sesuai generator dummy, dan aturan "satu mahasiswa tidak mendapat tugas
 * yang sama dua kali" terpenuhi.
 */
import type { NeonQueryFunction } from "@neondatabase/serverless";
import { compareSync } from "bcryptjs";

import {
  buatDaftarMahasiswa,
  buatDaftarMataKuliah,
  buatDaftarPenugasanMahasiswa,
  buatDaftarTugasDetail,
  DOMAIN_EMAIL_DUMMY,
  MAHASISWA_PER_KELAS,
  PASSWORD_DEMO,
  penugasanTahap2,
  tugasTahap2,
  type KelasRow,
  type MataKuliahSeed,
  type PenugasanMahasiswaSeed,
  type PenugasanRow,
  type TugasDetailSeed,
  type TugasRow,
} from "./dummy";

type Sql = NeonQueryFunction<false, false>;

type MahasiswaDb = {
  id_mahasiswa: string;
  id_kelas: string;
  nama: string;
  email: string;
  kata_sandi_hash: string;
};

export type LaporanVerifikasi = {
  ok: boolean;
  baris: string[];
};

export async function verifikasiTahap2(sql: Sql): Promise<LaporanVerifikasi> {
  const baris: string[] = [];
  let ok = true;

  function cek(nama: string, lulus: boolean, detail: string) {
    baris.push(`${lulus ? "[OK]   " : "[GAGAL]"} ${nama}: ${detail}`);
    if (!lulus) ok = false;
  }

  const kelas = (await sql`
    select id_kelas, bidang, kelas from remindu.kelas order by id_kelas
  `) as unknown as KelasRow[];
  // Verifikasi Tahap 2 hanya mencakup data asli Tahap 2 (tugas berawalan T,
  // penugasan A.../P-...). Tugas & penugasan buatan dosen (Tahap 6) diverifikasi
  // terpisah di `verifikasi-tahap6.ts`.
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

  const mkDb = (await sql`
    select id_mk, id_kelas, kode_mk, nama_mk, sks::int as sks
    from remindu.mata_kuliah order by id_mk
  `) as unknown as MataKuliahSeed[];
  const mhsDb = (await sql`
    select id_mahasiswa, id_kelas, nama, email, kata_sandi_hash
    from remindu.mahasiswa order by id_mahasiswa
  `) as unknown as MahasiswaDb[];
  const detailDbSemua = (await sql`
    select id_tugas, id_mk, judul
    from remindu.tugas_detail order by id_tugas
  `) as unknown as TugasDetailSeed[];
  const detailDb = detailDbSemua.filter((d) => tugasTahap2(d.id_tugas));
  const petaDbSemua = (await sql`
    select id_penugasan, id_mahasiswa, id_tugas
    from remindu.penugasan_mahasiswa order by id_penugasan
  `) as unknown as PenugasanMahasiswaSeed[];
  const petaDb = petaDbSemua.filter((p) => penugasanTahap2(p.id_penugasan));

  // --- Harapan dari generator dummy -------------------------------------
  const mkHarapan = buatDaftarMataKuliah(kelas);
  const mhsHarapan = buatDaftarMahasiswa(kelas);
  const detailHarapan = buatDaftarTugasDetail(kelas, tugas, mkHarapan);
  const petaHarapan = buatDaftarPenugasanMahasiswa(tugas, penugasan, mhsHarapan);
  const penugasanReguler = penugasan.filter((p) => /^A\d+$/.test(p.id_penugasan));

  // --- 1. mata_kuliah ----------------------------------------------------
  const petaMkDb = new Map(mkDb.map((b) => [b.id_mk, b]));
  const mkBeda = mkHarapan.filter((h) => {
    const a = petaMkDb.get(h.id_mk);
    return (
      !a ||
      a.id_kelas !== h.id_kelas ||
      a.kode_mk !== h.kode_mk ||
      a.nama_mk !== h.nama_mk ||
      Number(a.sks) !== h.sks
    );
  });
  cek(
    "Jumlah mata_kuliah",
    mkDb.length === 48 && mkHarapan.length === 48,
    `${mkDb.length} baris (harapan 48 = 12 kelas x 4)`,
  );
  cek(
    "Isi mata_kuliah sesuai generator dummy",
    mkBeda.length === 0 && mkDb.length === mkHarapan.length,
    mkBeda.length === 0
      ? "seluruh kolom cocok"
      : `${mkBeda.length} baris berbeda, mis. ${mkBeda[0]?.id_mk}`,
  );

  // --- 2. mahasiswa ------------------------------------------------------
  const petaMhsDb = new Map(mhsDb.map((b) => [b.id_mahasiswa, b]));
  const mhsBeda = mhsHarapan.filter((h) => {
    const a = petaMhsDb.get(h.id_mahasiswa);
    return (
      !a ||
      a.id_kelas !== h.id_kelas ||
      a.nama !== h.nama ||
      a.email !== h.email
    );
  });
  cek(
    "Jumlah mahasiswa",
    mhsDb.length === 252 && mhsHarapan.length === 252,
    `${mhsDb.length} baris (harapan 252 = 12 kelas x ${MAHASISWA_PER_KELAS})`,
  );
  cek(
    "Isi mahasiswa sesuai generator dummy (id, kelas, nama, email)",
    mhsBeda.length === 0 && mhsDb.length === mhsHarapan.length,
    mhsBeda.length === 0
      ? "seluruh kolom cocok"
      : `${mhsBeda.length} baris berbeda, mis. ${mhsBeda[0]?.id_mahasiswa}`,
  );

  const jumlahPerKelas = new Map<string, number>();
  for (const m of mhsDb) {
    jumlahPerKelas.set(m.id_kelas, (jumlahPerKelas.get(m.id_kelas) ?? 0) + 1);
  }
  const kelasSalah = [...jumlahPerKelas.entries()].filter(
    ([, jumlah]) => jumlah !== MAHASISWA_PER_KELAS,
  );
  cek(
    "Sebaran mahasiswa per kelas",
    jumlahPerKelas.size === 12 && kelasSalah.length === 0,
    kelasSalah.length === 0
      ? "12 kelas, masing-masing 21 mahasiswa"
      : `kelas tidak sesuai: ${kelasSalah.map(([k, n]) => `${k}=${n}`).join(", ")}`,
  );

  const emailUnik = new Set(mhsDb.map((m) => m.email)).size === mhsDb.length;
  const emailDummy = mhsDb.every((m) => m.email.endsWith(`@${DOMAIN_EMAIL_DUMMY}`));
  cek(
    "Email dummy & unik",
    emailUnik && emailDummy,
    emailUnik && emailDummy
      ? `semua berakhiran @${DOMAIN_EMAIL_DUMMY}`
      : "ada email duplikat atau bukan domain dummy",
  );

  const formatHashSah = mhsDb.every(
    (m) => /^\$2[aby]\$\d{2}\$/.test(m.kata_sandi_hash) && m.kata_sandi_hash.length === 60,
  );
  const bukanTeksBiasa = mhsDb.every((m) => m.kata_sandi_hash !== PASSWORD_DEMO);
  cek(
    "Sandi tersimpan sebagai hash bcrypt",
    formatHashSah && bukanTeksBiasa,
    formatHashSah && bukanTeksBiasa
      ? "format $2x$..., bukan teks biasa"
      : "ada hash yang formatnya tidak dikenal",
  );

  const sampelAkun = ["M001", "M085", "M169"];
  const sandiCocok =
    sampelAkun.length === 3 &&
    sampelAkun.every((id) => {
      const m = petaMhsDb.get(id);
      return m ? compareSync(PASSWORD_DEMO, m.kata_sandi_hash) : false;
    });
  cek(
    "Sampel akun cocok dengan sandi demo",
    sandiCocok,
    sandiCocok
      ? `${sampelAkun.join(", ")} lolos bcrypt.compare`
      : "bcrypt.compare gagal untuk salah satu sampel",
  );

  // --- 3. tugas_detail ---------------------------------------------------
  const petaDetailDb = new Map(detailDb.map((b) => [b.id_tugas, b]));
  const detailBeda = detailHarapan.filter((h) => {
    const a = petaDetailDb.get(h.id_tugas);
    return !a || a.id_mk !== h.id_mk || a.judul !== h.judul;
  });
  cek(
    "Jumlah tugas_detail",
    detailDb.length === 233 && detailHarapan.length === 233,
    `${detailDb.length} baris (harapan 233 = seluruh tugas)`,
  );
  cek(
    "Judul & mata kuliah setiap tugas sesuai generator dummy",
    detailBeda.length === 0 && detailDb.length === detailHarapan.length,
    detailBeda.length === 0
      ? "seluruh baris cocok"
      : `${detailBeda.length} baris berbeda, mis. ${detailBeda[0]?.id_tugas}`,
  );

  const kelasPerTugas = new Map(tugas.map((t) => [t.id_tugas, t.id_kelas]));
  const judulPerKelas = new Map<string, Set<string>>();
  let judulGanda = 0;
  for (const d of detailDb) {
    const kelasId = kelasPerTugas.get(d.id_tugas) ?? "?";
    const set = judulPerKelas.get(kelasId) ?? new Set<string>();
    if (set.has(d.judul)) judulGanda++;
    set.add(d.judul);
    judulPerKelas.set(kelasId, set);
  }
  cek(
    "Judul tugas unik dalam satu kelas",
    judulGanda === 0,
    judulGanda === 0 ? "tidak ada judul kembar per kelas" : `${judulGanda} judul kembar`,
  );

  // --- 4. penugasan_mahasiswa -------------------------------------------
  const petaMapDb = new Map(petaDb.map((b) => [b.id_penugasan, b]));
  const petaBeda = petaHarapan.filter((h) => {
    const a = petaMapDb.get(h.id_penugasan);
    return (
      !a ||
      a.id_mahasiswa !== h.id_mahasiswa ||
      a.id_tugas !== h.id_tugas
    );
  });
  cek(
    "Jumlah penugasan_mahasiswa",
    petaDb.length === 4830 &&
      petaHarapan.length === 4830 &&
      petaHarapan.length === penugasanReguler.length,
    `${petaDb.length} baris (harapan 4.830 = seluruh penugasan reguler)`,
  );
  cek(
    "Pemetaan penugasan -> mahasiswa sesuai generator",
    petaBeda.length === 0 && petaDb.length === petaHarapan.length,
    petaBeda.length === 0
      ? "seluruh baris cocok"
      : `${petaBeda.length} baris berbeda, mis. ${petaBeda[0]?.id_penugasan}`,
  );

  // --- 5. Invarian di level database ------------------------------------
  const [invarian] = (await sql`
    select
      (select count(*)::int
         from remindu.penugasan p
        where p.id_penugasan ~ '^A[0-9]+$'
          and not exists (
            select 1 from remindu.penugasan_mahasiswa pm
             where pm.id_penugasan = p.id_penugasan
          )) as reguler_tanpa_peta,
      (select count(*)::int
         from remindu.penugasan_mahasiswa pm
        where pm.id_penugasan ~ '^P-') as uji_terpetakan,
      (select count(*)::int
         from remindu.penugasan_mahasiswa pm
         join remindu.penugasan p on p.id_penugasan = pm.id_penugasan
        where p.id_tugas <> pm.id_tugas) as id_tugas_tidak_cocok,
      (select count(*)::int
         from (select id_mahasiswa, id_tugas
                 from remindu.penugasan_mahasiswa
                group by id_mahasiswa, id_tugas
               having count(*) > 1) d) as pasangan_ganda,
      (select count(*)::int
         from (select t.id_tugas
                 from remindu.tugas t
                 left join remindu.penugasan_mahasiswa pm on pm.id_tugas = t.id_tugas
                where t.id_tugas ~ '^T[0-9]+$'
                group by t.id_tugas
               having count(pm.id_penugasan) <> 21) d) as tugas_tidak_21_peta,
      (select count(*)::int
         from remindu.mahasiswa m
        where not exists (
          select 1 from remindu.penugasan_mahasiswa pm
           where pm.id_mahasiswa = m.id_mahasiswa
        )) as mahasiswa_tanpa_peta,
      (select count(*)::int
         from (
           select m.id_mahasiswa,
                  (select count(*) from remindu.penugasan_mahasiswa pm
                    where pm.id_mahasiswa = m.id_mahasiswa
                      and pm.id_penugasan ~ '^A[0-9]+$') as dimiliki,
                  (select count(*) from remindu.tugas t
                    where t.id_kelas = m.id_kelas
                      and t.id_tugas ~ '^T[0-9]+$') as tugas_kelas
             from remindu.mahasiswa m
         ) x
        where dimiliki <> tugas_kelas) as mahasiswa_selisih,
      (select count(*)::int
         from remindu.tugas_detail td
         join remindu.tugas t on t.id_tugas = td.id_tugas
         join remindu.mata_kuliah mk on mk.id_mk = td.id_mk
        where t.id_kelas <> mk.id_kelas) as mk_beda_kelas,
      (select count(*)::int
         from remindu.tugas_detail td
         join remindu.tugas t on t.id_tugas = td.id_tugas
        where t.id_tugas ~ '^T-0[1-3]$') as detail_tugas_uji
  `) as unknown as [Record<string, number>];

  cek(
    "Semua penugasan reguler terpetakan",
    invarian.reguler_tanpa_peta === 0,
    `${invarian.reguler_tanpa_peta} penugasan reguler tanpa pemetaan`,
  );
  cek(
    "Penugasan uji (P-xx) tidak dipetakan",
    invarian.uji_terpetakan === 0,
    `${invarian.uji_terpetakan} penugasan uji terpetakan`,
  );
  cek(
    "id_tugas pada relasi cocok dengan penugasan",
    invarian.id_tugas_tidak_cocok === 0,
    `${invarian.id_tugas_tidak_cocok} baris tidak cocok`,
  );
  cek(
    "Aturan: satu mahasiswa tidak mendapat tugas yang sama dua kali",
    invarian.pasangan_ganda === 0,
    `${invarian.pasangan_ganda} pasangan (mahasiswa, tugas) ganda`,
  );
  cek(
    "Setiap tugas reguler dipetakan ke 21 mahasiswa berbeda",
    invarian.tugas_tidak_21_peta === 0,
    `${invarian.tugas_tidak_21_peta} tugas tidak berjumlah 21`,
  );
  cek(
    "Setiap mahasiswa mendapat pemetaan",
    invarian.mahasiswa_tanpa_peta === 0 && invarian.mahasiswa_selisih === 0,
    `${invarian.mahasiswa_tanpa_peta} tanpa pemetaan, ${invarian.mahasiswa_selisih} tidak lengkap`,
  );
  cek(
    "Mata kuliah tugas berasal dari kelas yang sama",
    invarian.mk_beda_kelas === 0,
    `${invarian.mk_beda_kelas} tugas dengan mata kuliah beda kelas`,
  );
  cek(
    "Tugas uji tetap punya detail (tetapi tidak dipetakan ke mahasiswa)",
    invarian.detail_tugas_uji === 3,
    `${invarian.detail_tugas_uji} tugas uji punya judul & mata kuliah`,
  );

  return { ok, baris };
}
