/**
 * Verifikasi Tahap 6 (read-only): akun dosen demo, pemetaan kelas, integritas
 * tugas buatan dosen (Bxxxx), serta konsistensi berkas pengumpulan (UBxxxxxx).
 */
import type { NeonQueryFunction } from "@neondatabase/serverless";
import { compareSync } from "bcryptjs";

import {
  buatDaftarDosenKelas,
  DAFTAR_DOSEN_DEMO,
  PASSWORD_DEMO,
  type DosenKelasSeed,
  type KelasRow,
} from "./dummy";
import type { LaporanVerifikasi } from "./verifikasi";

type Sql = NeonQueryFunction<false, false>;

const JENIS_VALID = ["Analisis", "Laporan", "Latihan", "Proyek"];

const POLA_TUGAS_BARU = /^B[0-9]{4}$/;

type BarisDosen = {
  id_dosen: string;
  nama: string;
  email: string;
  kata_sandi_hash: string;
};

type BarisTugasB = {
  id_tugas: string;
  id_kelas: string;
  jenis: string;
  waktu_terbit: string | Date;
  tenggat: string | Date;
  estimasi_jam: number;
};

type BarisDetailB = {
  id_tugas: string;
  id_mk: string;
  judul: string;
  id_kelas_mk: string;
  id_kelas_tugas: string;
};

type BarisUrutan = {
  last_value: number | string;
  is_called: boolean;
};

export async function verifikasiTahap6(sql: Sql): Promise<LaporanVerifikasi> {
  const baris: string[] = [];
  let ok = true;

  function cek(nama: string, lulus: boolean, detail: string) {
    baris.push(`${lulus ? "[OK]   " : "[GAGAL]"} ${nama}: ${detail}`);
    if (!lulus) ok = false;
  }

  // --- 1. Objek migrasi 0003 ---------------------------------------------
  const [objek] = (await sql`
    select
      to_regclass('remindu.dosen') is not null as t_dosen,
      to_regclass('remindu.dosen_kelas') is not null as t_dosen_kelas,
      to_regclass('remindu.tugas_dosen') is not null as t_tugas_dosen,
      to_regclass('remindu.pengumpulan_berkas') is not null as t_pengumpulan_berkas,
      to_regclass('remindu.nomor_tugas_baru') is not null as s_nomor_tugas,
      to_regclass('remindu.nomor_unggah_baru') is not null as s_nomor_unggah,
      exists (
        select 1 from remindu.migrasi
        where nama_file = '0003_tahap6_dosen_pengumpulan.sql'
      ) as migrasi_0003
  `) as unknown as [
    {
      t_dosen: boolean;
      t_dosen_kelas: boolean;
      t_tugas_dosen: boolean;
      t_pengumpulan_berkas: boolean;
      s_nomor_tugas: boolean;
      s_nomor_unggah: boolean;
      migrasi_0003: boolean;
    },
  ];
  const objekLengkap =
    objek.t_dosen &&
    objek.t_dosen_kelas &&
    objek.t_tugas_dosen &&
    objek.t_pengumpulan_berkas &&
    objek.s_nomor_tugas &&
    objek.s_nomor_unggah &&
    objek.migrasi_0003;
  cek(
    "Objek migrasi 0003 lengkap",
    objekLengkap,
    objekLengkap
      ? "4 tabel + 2 sequence + catatan migrasi 0003"
      : `tabel=${objek.t_dosen}/${objek.t_dosen_kelas}/${objek.t_tugas_dosen}/${objek.t_pengumpulan_berkas}, sequence=${objek.s_nomor_tugas}/${objek.s_nomor_unggah}, migrasi=${objek.migrasi_0003}`,
  );

  // --- 2. Akun dosen demo ------------------------------------------------
  const kelas = (await sql`
    select id_kelas, bidang, kelas from remindu.kelas order by id_kelas
  `) as unknown as KelasRow[];
  const dosenDb = (await sql`
    select id_dosen, nama, email, kata_sandi_hash
    from remindu.dosen
    order by id_dosen
  `) as unknown as BarisDosen[];

  const petaDosen = new Map(dosenDb.map((d) => [d.id_dosen, d]));
  const dosenBeda = DAFTAR_DOSEN_DEMO.filter((h) => {
    const a = petaDosen.get(h.id_dosen);
    return !a || a.nama !== h.nama || a.email !== h.email;
  });
  cek(
    "Akun dosen demo lengkap (D001–D003)",
    dosenDb.length === DAFTAR_DOSEN_DEMO.length && dosenBeda.length === 0,
    dosenDb.length === DAFTAR_DOSEN_DEMO.length && dosenBeda.length === 0
      ? `${dosenDb.length} akun sesuai daftar dummy`
      : `${dosenDb.length} baris, ${dosenBeda.length} berbeda, mis. ${dosenBeda[0]?.id_dosen}`,
  );

  const hashSah = dosenDb.every(
    (d) =>
      /^\$2[aby]\$\d{2}\$/.test(d.kata_sandi_hash) &&
      d.kata_sandi_hash.length === 60 &&
      d.kata_sandi_hash !== PASSWORD_DEMO,
  );
  const sandiCocok = dosenDb.every((d) => {
    try {
      return compareSync(PASSWORD_DEMO, d.kata_sandi_hash);
    } catch {
      return false;
    }
  });
  cek(
    "Sandi dosen ter-hash bcrypt & cocok sandi demo",
    hashSah && sandiCocok && dosenDb.length === DAFTAR_DOSEN_DEMO.length,
    hashSah && sandiCocok
      ? `${dosenDb.length} akun lolos bcrypt.compare`
      : `format=${hashSah}, cocok=${sandiCocok}`,
  );

  const [bentrokEmail] = (await sql`
    select
      (select count(*)::int from remindu.mahasiswa m
        join remindu.dosen d on lower(m.email) = lower(d.email)) as mhs_dosen,
      (select count(distinct lower(email))::int from remindu.dosen) as email_unik
  `) as unknown as [{ mhs_dosen: number; email_unik: number }];
  cek(
    "Email dosen unik & tidak bentrok dengan mahasiswa",
    bentrokEmail.mhs_dosen === 0 &&
      bentrokEmail.email_unik === dosenDb.length,
    `${bentrokEmail.mhs_dosen} bentrok dengan mahasiswa, ${bentrokEmail.email_unik} email unik`,
  );

  // --- 3. Pemetaan dosen_kelas -------------------------------------------
  const dosenKelasDb = (await sql`
    select id_dosen, id_kelas from remindu.dosen_kelas
    order by id_dosen, id_kelas
  `) as unknown as DosenKelasSeed[];
  const harapanDosenKelas = buatDaftarDosenKelas(kelas);
  const kunciDb = dosenKelasDb
    .map((r) => `${r.id_dosen}->${r.id_kelas}`)
    .join("|");
  const kunciHarapan = harapanDosenKelas
    .map((r) => `${r.id_dosen}->${r.id_kelas}`)
    .join("|");
  cek(
    "Pemetaan dosen_kelas sesuai bidang (12 baris)",
    dosenKelasDb.length === 12 &&
      harapanDosenKelas.length === 12 &&
      kunciDb === kunciHarapan,
    dosenKelasDb.length === 12 && kunciDb === kunciHarapan
      ? "3 dosen x 4 kelas paralel bidangnya"
      : `${dosenKelasDb.length} baris (harapan 12), cocok=${kunciDb === kunciHarapan}`,
  );

  // --- 4. Tugas buatan dosen (Bxxxx) -------------------------------------
  const [formatAsing] = (await sql`
    select
      (select count(*)::int from remindu.tugas
        where id_tugas !~ '^T' and id_tugas !~ '^B[0-9]{4}$') as tugas_asing,
      (select count(*)::int from remindu.penugasan
        where id_penugasan !~ '^A[0-9]+$'
          and id_penugasan !~ '^P-[0-9]+$'
          and id_penugasan !~ '^B[0-9]{4}-[0-9]{2}$') as penugasan_asing,
      (select count(*)::int from remindu.pengumpulan
        where id_unggah !~ '^U[0-9]{6}$'
          and id_unggah !~ '^UB[0-9]{6}$') as unggah_asing
  `) as unknown as [
    { tugas_asing: number; penugasan_asing: number; unggah_asing: number },
  ];
  cek(
    "Format ID data Tahap 6 dikenali (Bxxxx / Bxxxx-NN / UBxxxxxx)",
    formatAsing.tugas_asing === 0 &&
      formatAsing.penugasan_asing === 0 &&
      formatAsing.unggah_asing === 0,
    `tugas asing=${formatAsing.tugas_asing}, penugasan asing=${formatAsing.penugasan_asing}, unggahan asing=${formatAsing.unggah_asing}`,
  );

  const tugasB = (await sql`
    select id_tugas, id_kelas, jenis, waktu_terbit, tenggat, estimasi_jam::int as estimasi_jam
    from remindu.tugas
    where id_tugas ~ '^B[0-9]{4}$'
    order by id_tugas
  `) as unknown as BarisTugasB[];

  const tugasBTidakValid = tugasB.filter(
    (t) =>
      !JENIS_VALID.includes(t.jenis) ||
      Number(t.estimasi_jam) < 1 ||
      Number(t.estimasi_jam) > 24 ||
      new Date(t.tenggat).getTime() <= new Date(t.waktu_terbit).getTime() ||
      !POLA_TUGAS_BARU.test(t.id_tugas) ||
      !kelas.some((k) => k.id_kelas === t.id_kelas),
  );
  cek(
    "Atribut tugas buatan dosen valid",
    tugasBTidakValid.length === 0,
    tugasBTidakValid.length === 0
      ? `${tugasB.length} tugas B, jenis/estimasi/tenggat/kelas valid`
      : `${tugasBTidakValid.length} tidak valid, mis. ${tugasBTidakValid[0]?.id_tugas}`,
  );

  const detailB = (await sql`
    select td.id_tugas, td.id_mk, td.judul, mk.id_kelas as id_kelas_mk,
           t.id_kelas as id_kelas_tugas
    from remindu.tugas_detail td
    join remindu.tugas t on t.id_tugas = td.id_tugas
    join remindu.mata_kuliah mk on mk.id_mk = td.id_mk
    where t.id_tugas ~ '^B[0-9]{4}$'
    order by td.id_tugas
  `) as unknown as BarisDetailB[];

  const detailBTidakValid = detailB.filter((d) => {
    const panjang = d.judul.trim().length;
    return (
      d.id_kelas_mk !== d.id_kelas_tugas ||
      panjang < 3 ||
      panjang > 120
    );
  });
  cek(
    "Setiap tugas B punya detail (MK sekelas, judul 3–120 karakter)",
    detailB.length === tugasB.length && detailBTidakValid.length === 0,
    detailB.length === tugasB.length && detailBTidakValid.length === 0
      ? `${detailB.length} detail cocok`
      : `detail=${detailB.length}/${tugasB.length}, tidak valid=${detailBTidakValid.length}`,
  );

  const [judulKembar] = (await sql`
    select count(*)::int as jumlah from (
      select t.id_kelas, lower(btrim(td.judul)) as judul
      from remindu.tugas t
      join remindu.tugas_detail td on td.id_tugas = t.id_tugas
      group by 1, 2
      having count(*) > 1
    ) x
  `) as unknown as [{ jumlah: number }];
  cek(
    "Judul tugas unik per kelas (case-insensitive, seluruh tugas)",
    judulKembar.jumlah === 0,
    `${judulKembar.jumlah} judul kembar`,
  );

  const [tugasDosen] = (await sql`
    select
      (select count(*)::int from remindu.tugas_dosen) as jumlah,
      (select count(*)::int from remindu.tugas_dosen td
        where td.id_tugas !~ '^B[0-9]{4}$') as bukan_b,
      (select count(*)::int from remindu.tugas t
        where t.id_tugas ~ '^B[0-9]{4}$'
          and not exists (
            select 1 from remindu.tugas_dosen td where td.id_tugas = t.id_tugas
          )) as b_tanpa_catatan,
      (select count(*)::int from remindu.tugas_dosen td
        join remindu.tugas t on t.id_tugas = td.id_tugas
        where td.dibuat_pada <> t.waktu_terbit) as waktu_beda,
      (select count(*)::int from remindu.tugas_dosen td
        join remindu.tugas t on t.id_tugas = td.id_tugas
        where not exists (
          select 1 from remindu.dosen_kelas dk
          where dk.id_dosen = td.id_dosen and dk.id_kelas = t.id_kelas
        )) as bukan_pengampu
  `) as unknown as [
    {
      jumlah: number;
      bukan_b: number;
      b_tanpa_catatan: number;
      waktu_beda: number;
      bukan_pengampu: number;
    },
  ];
  cek(
    "Catatan tugas_dosen cocok dengan tugas B & dosen pengampu kelas",
    tugasDosen.jumlah === tugasB.length &&
      tugasDosen.bukan_b === 0 &&
      tugasDosen.b_tanpa_catatan === 0 &&
      tugasDosen.waktu_beda === 0 &&
      tugasDosen.bukan_pengampu === 0,
    `catatan=${tugasDosen.jumlah}/${tugasB.length}, bukan B=${tugasDosen.bukan_b}, tanpa catatan=${tugasDosen.b_tanpa_catatan}, waktu beda=${tugasDosen.waktu_beda}, bukan pengampu=${tugasDosen.bukan_pengampu}`,
  );

  const [invarianB] = (await sql`
    select
      (select count(*)::int from remindu.penugasan p
        where p.id_penugasan ~ '^B[0-9]{4}-[0-9]{2}$'
          and split_part(p.id_penugasan, '-', 1) <> p.id_tugas) as tugas_tidak_cocok,
      (select count(*)::int from remindu.tugas t
        where t.id_tugas ~ '^B[0-9]{4}$'
          and (select count(*) from remindu.penugasan p
                where p.id_tugas = t.id_tugas) <> 21) as tugas_b_tidak_21,
      (select count(*)::int from remindu.tugas t
        where t.id_tugas ~ '^B[0-9]{4}$'
          and (select count(*) from remindu.penugasan_mahasiswa pm
                where pm.id_tugas = t.id_tugas) <> 21) as peta_b_tidak_21,
      (select count(*)::int from remindu.tugas t
        where t.id_tugas ~ '^B[0-9]{4}$'
          and (select count(distinct pm.id_mahasiswa)
                 from remindu.penugasan_mahasiswa pm
                where pm.id_tugas = t.id_tugas) <> 21) as mahasiswa_b_tidak_21,
      (select count(*)::int from (
        select pm.id_penugasan from remindu.penugasan_mahasiswa pm
        where pm.id_penugasan ~ '^B[0-9]{4}-[0-9]{2}$'
        group by pm.id_penugasan
        having count(*) <> 1) x) as penugasan_b_peta_ganda,
      (select count(*)::int from remindu.tugas t
        where t.id_tugas ~ '^B[0-9]{4}$'
          and exists (
            select 1
            from remindu.penugasan_mahasiswa pm
            join remindu.mahasiswa m on m.id_mahasiswa = pm.id_mahasiswa
            where pm.id_tugas = t.id_tugas and m.id_kelas <> t.id_kelas
          )) as mahasiswa_beda_kelas,
      (select count(*)::int from (
        select pm.id_penugasan, pm.id_tugas,
               row_number() over (
                 partition by pm.id_tugas order by pm.id_mahasiswa
               ) as urut
        from remindu.penugasan_mahasiswa pm
        where pm.id_tugas ~ '^B[0-9]{4}$'
      ) x
      where x.id_penugasan <> x.id_tugas || '-' || lpad(x.urut::text, 2, '0')) as nomor_urut_beda
  `) as unknown as [
    {
      tugas_tidak_cocok: number;
      tugas_b_tidak_21: number;
      peta_b_tidak_21: number;
      mahasiswa_b_tidak_21: number;
      penugasan_b_peta_ganda: number;
      mahasiswa_beda_kelas: number;
      nomor_urut_beda: number;
    },
  ];
  const invarianBList = [
    ["id tugas tidak cocok", invarianB.tugas_tidak_cocok],
    ["tugas B tanpa 21 penugasan", invarianB.tugas_b_tidak_21],
    ["tugas B tanpa 21 pemetaan", invarianB.peta_b_tidak_21],
    ["mahasiswa unik bukan 21", invarianB.mahasiswa_b_tidak_21],
    ["penugasan B dipetakan ganda", invarianB.penugasan_b_peta_ganda],
    ["mahasiswa beda kelas", invarianB.mahasiswa_beda_kelas],
    ["nomor urut Bxxxx-NN tidak sesuai", invarianB.nomor_urut_beda],
  ] as const;
  const invarianBGagal = invarianBList.filter(([, nilai]) => nilai !== 0);
  cek(
    "Setiap tugas B punya 21 penugasan Bxxxx-NN untuk 21 mahasiswa kelasnya",
    invarianBGagal.length === 0,
    invarianBGagal.length === 0
      ? `${tugasB.length} tugas B konsisten`
      : invarianBGagal.map(([nama, nilai]) => `${nama}=${nilai}`).join(", "),
  );

  // --- 5. Berkas pengumpulan (UBxxxxxx) ----------------------------------
  const [berkas] = (await sql`
    select
      (select count(*)::int from remindu.pengumpulan_berkas) as jumlah_berkas,
      (select count(*)::int from remindu.pengumpulan
        where id_unggah ~ '^UB[0-9]{6}$') as jumlah_unggah_baru,
      (select count(*)::int from remindu.pengumpulan p
        where p.id_unggah ~ '^UB[0-9]{6}$' and p.hasil <> 'Berhasil') as unggah_bukan_berhasil,
      (select count(*)::int from remindu.pengumpulan p
        where p.id_unggah ~ '^UB[0-9]{6}$'
          and not exists (
            select 1 from remindu.pengumpulan_berkas b
            where b.id_unggah = p.id_unggah
          )) as unggah_tanpa_berkas,
      (select count(*)::int from remindu.pengumpulan_berkas b
        where b.id_unggah !~ '^UB[0-9]{6}$') as berkas_bukan_baru,
      (select count(*)::int from remindu.pengumpulan_berkas b
        join remindu.pengumpulan p on p.id_unggah = b.id_unggah
        where p.hasil <> 'Berhasil') as berkas_bukan_berhasil,
      (select count(*)::int from remindu.pengumpulan_berkas b
        where b.ukuran_byte <= 0
           or b.ukuran_byte > 2097152
           or length(btrim(b.nama_berkas)) = 0
           or length(b.isi_base64) = 0) as berkas_tidak_valid,
      (select count(*)::int from (
        select p.id_penugasan
        from remindu.pengumpulan p
        where p.hasil = 'Berhasil'
          and p.id_penugasan in (
            select p2.id_penugasan from remindu.pengumpulan p2
            where p2.id_unggah ~ '^UB[0-9]{6}$'
          )
        group by p.id_penugasan
        having count(*) > 1) x) as penugasan_berhasil_ganda
  `) as unknown as [
    {
      jumlah_berkas: number;
      jumlah_unggah_baru: number;
      unggah_bukan_berhasil: number;
      unggah_tanpa_berkas: number;
      berkas_bukan_baru: number;
      berkas_bukan_berhasil: number;
      berkas_tidak_valid: number;
      penugasan_berhasil_ganda: number;
    },
  ];
  cek(
    "Berkas pengumpulan 1:1 dengan unggahan Berhasil baru (UBxxxxxx)",
    berkas.jumlah_berkas === berkas.jumlah_unggah_baru &&
      berkas.unggah_bukan_berhasil === 0 &&
      berkas.unggah_tanpa_berkas === 0 &&
      berkas.berkas_bukan_baru === 0 &&
      berkas.berkas_bukan_berhasil === 0 &&
      berkas.berkas_tidak_valid === 0,
    `berkas=${berkas.jumlah_berkas}, unggahan UB=${berkas.jumlah_unggah_baru}, beda status=${berkas.unggah_bukan_berhasil}/${berkas.berkas_bukan_berhasil}, tanpa berkas=${berkas.unggah_tanpa_berkas}, berkas asing=${berkas.berkas_bukan_baru}, tidak valid=${berkas.berkas_tidak_valid}`,
  );
  cek(
    "Pengumpulan berhasil lewat unggahan hanya tercatat sekali per penugasan",
    berkas.penugasan_berhasil_ganda === 0,
    `${berkas.penugasan_berhasil_ganda} penugasan dengan Berhasil ganda`,
  );

  // --- 6. Sequence tidak tertinggal dari data ----------------------------
  const [urutanTugas] = (await sql`
    select last_value::bigint as last_value, is_called
    from remindu.nomor_tugas_baru
  `) as unknown as [BarisUrutan];
  const [urutanUnggah] = (await sql`
    select last_value::bigint as last_value, is_called
    from remindu.nomor_unggah_baru
  `) as unknown as [BarisUrutan];

  const [maks] = (await sql`
    select
      coalesce(max(substring(id_tugas from 2)::int)
        filter (where id_tugas ~ '^B[0-9]{4}$'), 0)::int as maks_tugas,
      coalesce(max(substring(id_unggah from 3)::int)
        filter (where id_unggah ~ '^UB[0-9]{6}$'), 0)::int as maks_unggah
    from (
      select id_tugas, null::text as id_unggah from remindu.tugas
      union all
      select null::text, id_unggah from remindu.pengumpulan
    ) gabung
  `) as unknown as [{ maks_tugas: number; maks_unggah: number }];

  const berikutTugas =
    Number(urutanTugas.last_value) + (urutanTugas.is_called ? 1 : 0);
  const berikutUnggah =
    Number(urutanUnggah.last_value) + (urutanUnggah.is_called ? 1 : 0);
  cek(
    "Sequence nomor tugas & unggah di depan data yang ada",
    berikutTugas > maks.maks_tugas && berikutUnggah > maks.maks_unggah,
    `tugas berikut=${berikutTugas} (maks B=${maks.maks_tugas}), unggah berikut=${berikutUnggah} (maks UB=${maks.maks_unggah})`,
  );

  return { ok, baris };
}
