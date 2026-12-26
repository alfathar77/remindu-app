/**
 * Definisi + generator data DUMMY Tahap 2 (tanpa akses database).
 *
 * Semua nama mahasiswa, email, judul tugas, dan mata kuliah di sini fiktif.
 * Dipakai bersama oleh `scripts/seed.ts` dan `scripts/verifikasi-tahap2.ts`
 * supaya hasil seed dapat diverifikasi ulang secara deterministik.
 */

export type KelasRow = { id_kelas: string; bidang: string; kelas: string };
export type TugasRow = {
  id_tugas: string;
  id_kelas: string;
  jenis: string;
  waktu_terbit?: string | Date;
  tenggat?: string | Date;
};
export type PenugasanRow = { id_penugasan: string; id_tugas: string };

export type MataKuliahSeed = {
  id_mk: string;
  id_kelas: string;
  kode_mk: string;
  nama_mk: string;
  sks: number;
};

export type MahasiswaSeed = {
  id_mahasiswa: string;
  id_kelas: string;
  nama: string;
  email: string;
};

export type TugasDetailSeed = {
  id_tugas: string;
  id_mk: string;
  judul: string;
};

export type PenugasanMahasiswaSeed = {
  id_penugasan: string;
  id_mahasiswa: string;
  id_tugas: string;
};

export const MAHASISWA_PER_KELAS = 21;
export const PASSWORD_DEMO = "RemindU-Demo-2026";
export const DOMAIN_EMAIL_DUMMY = "remindu.test";

/**
 * Nama khusus yang menyimpang dari kombinasi generator (permintaan Tahap 6).
 * Kunci = id_mahasiswa; hanya berlaku untuk akun tersebut.
 */
export const NAMA_KHUSUS_MAHASISWA: Readonly<Record<string, string>> = {
  M067: "Mochammad Jibril Alfathar",
};

// ---------------------------------------------------------------------------
// Data dummy Tahap 6 — akun dosen demo (3 bidang, masing-masing 4 kelas paralel)
// ---------------------------------------------------------------------------

export type DosenSeed = {
  id_dosen: string;
  nama: string;
  email: string;
  bidang: string;
};

export const DAFTAR_DOSEN_DEMO: readonly DosenSeed[] = [
  {
    id_dosen: "D001",
    nama: "Dr. Bimo Aryasatya, M.Kom.",
    email: "dosen.data@remindu.test",
    bidang: "Data",
  },
  {
    id_dosen: "D002",
    nama: "Dr. Sekar Ayu Wulandari, M.M.",
    email: "dosen.bisnis@remindu.test",
    bidang: "Bisnis",
  },
  {
    id_dosen: "D003",
    nama: "Dr. Yudha Pranata, M.T.",
    email: "dosen.teknologi@remindu.test",
    bidang: "Teknologi",
  },
];

export type DosenKelasSeed = { id_dosen: string; id_kelas: string };

/** Pemetaan dosen demo ke seluruh kelas paralel pada bidangnya (12 baris). */
export function buatDaftarDosenKelas(
  kelasUrut: readonly KelasRow[],
): DosenKelasSeed[] {
  const hasil: DosenKelasSeed[] = [];
  for (const dosen of DAFTAR_DOSEN_DEMO) {
    for (const k of kelasUrut) {
      if (k.bidang === dosen.bidang) {
        hasil.push({ id_dosen: dosen.id_dosen, id_kelas: k.id_kelas });
      }
    }
  }
  return hasil;
}

// ---------------------------------------------------------------------------
// Pemisah data asli Tahap 2 vs data buatan dosen (Tahap 6)
// ---------------------------------------------------------------------------

/**
 * Tugas asli Tahap 2: T0001..T0230 dan tugas uji T-01..T-03 (semua berawalan "T").
 * Tugas buatan dosen lewat aplikasi berawalan "B" (mis. B0001) dan tidak termasuk.
 */
export function tugasTahap2(idTugas: string): boolean {
  return idTugas.startsWith("T");
}

/**
 * Penugasan asli Tahap 2: reguler A000001..A004830 dan uji P-01..P-50.
 * Penugasan buatan dosen berformat B0001-01 dan tidak termasuk.
 */
export function penugasanTahap2(idPenugasan: string): boolean {
  return /^A\d+$/.test(idPenugasan) || /^P-\d+$/.test(idPenugasan);
}

/** 4 mata kuliah dummy per bidang (dipakai untuk setiap kelas paralel di bidang itu). */
export const KURSUS_PER_BIDANG: Record<
  string,
  ReadonlyArray<{ kode: string; nama: string; sks: number }>
> = {
  Data: [
    { kode: "DATA101", nama: "Pengantar Analisis Data", sks: 3 },
    { kode: "DATA102", nama: "Basis Data Terapan", sks: 3 },
    { kode: "DATA103", nama: "Visualisasi Data", sks: 2 },
    { kode: "DATA104", nama: "Statistika Terapan", sks: 3 },
  ],
  Bisnis: [
    { kode: "BISN101", nama: "Pengantar Manajemen Bisnis", sks: 3 },
    { kode: "BISN102", nama: "Akuntansi untuk Pengambilan Keputusan", sks: 3 },
    { kode: "BISN103", nama: "Pemasaran Digital", sks: 2 },
    { kode: "BISN104", nama: "Operasi dan Rantai Pasok", sks: 3 },
  ],
  Teknologi: [
    { kode: "TEKN101", nama: "Algoritma dan Pemrograman", sks: 3 },
    { kode: "TEKN102", nama: "Jaringan Komputer", sks: 3 },
    { kode: "TEKN103", nama: "Rekayasa Perangkat Lunak", sks: 3 },
    { kode: "TEKN104", nama: "Keamanan Informasi", sks: 2 },
  ],
};

/** Topik dummy per bidang untuk membentuk judul tugas: "<Jenis> <Topik>". */
export const TOPIK_PER_BIDANG: Record<string, readonly string[]> = {
  Data: [
    "Pembersihan Data",
    "Eksplorasi Data",
    "Kualitas Data",
    "Segmentasi Pelanggan",
    "Tren Penjualan",
    "Ringkasan Statistik",
    "Visualisasi Dasbor",
    "Survei Kepuasan",
    "Data Keuangan",
    "Pengelolaan Stok",
    "Waktu Layanan",
    "Saluran Digital",
    "Riset Konsumen",
    "Risiko Kredit",
    "Biaya Logistik",
    "Umpan Balik Pengguna",
  ],
  Bisnis: [
    "Rencana Bisnis",
    "Analisis Pasar",
    "Laporan Keuangan",
    "Strategi Pemasaran",
    "Proses Operasional",
    "Studi Kelayakan",
    "Kepuasan Pelanggan",
    "Rantai Pasok",
    "Struktur Biaya",
    "Rencana Penjualan",
    "Kemitraan Distribusi",
    "Merek Produk",
    "Evaluasi Kinerja",
    "Anggaran Proyek",
    "Risiko Usaha",
    "Layanan Pelanggan",
  ],
  Teknologi: [
    "Algoritma Dasar",
    "Basis Data",
    "Jaringan Komputer",
    "Aplikasi Web",
    "Keamanan Informasi",
    "Rekayasa Perangkat Lunak",
    "Sistem Operasi",
    "Komputasi Awan",
    "Antarmuka Pengguna",
    "Pengujian Perangkat Lunak",
    "Manajemen Proyek TI",
    "Integrasi Sistem",
    "Arsitektur Layanan",
    "Pemrograman Berorientasi Objek",
    "Analisis Kebutuhan",
    "Otomatisasi Proses",
  ],
};

/** 28 nama depan + 12 nama belakang fiktif; kombinasinya unik untuk 252 mahasiswa. */
export const NAMA_DEPAN = [
  "Aditya",
  "Aisyah",
  "Bagas",
  "Bunga",
  "Citra",
  "Danang",
  "Dewi",
  "Dimas",
  "Fajar",
  "Farah",
  "Galih",
  "Hana",
  "Ilham",
  "Intan",
  "Joko",
  "Kartika",
  "Laras",
  "Luthfi",
  "Maya",
  "Naufal",
  "Nindya",
  "Panji",
  "Putri",
  "Raka",
  "Ratna",
  "Satria",
  "Salsabila",
  "Taufik",
] as const;

export const NAMA_BELAKANG = [
  "Pratama",
  "Wijaya",
  "Saputra",
  "Lestari",
  "Nugroho",
  "Maharani",
  "Hidayat",
  "Puspita",
  "Ramadhan",
  "Kusuma",
  "Anggraini",
  "Setiawan",
] as const;

function kodeUrut(nomor: number): string {
  return String(nomor).padStart(3, "0");
}

/** Tugas reguler berformat T0001..T0230; tugas uji T-01..T-03 diletakkan di akhir. */
export function kunciUrutTugas(idTugas: string): [number, number, string] {
  const cocok = /^T(\d+)$/.exec(idTugas);
  return cocok ? [0, Number(cocok[1]), idTugas] : [1, 0, idTugas];
}

export function bandingkanTugas(a: string, b: string): number {
  const ka = kunciUrutTugas(a);
  const kb = kunciUrutTugas(b);
  return ka[0] - kb[0] || ka[1] - kb[1] || ka[2].localeCompare(kb[2]);
}

export function tugasReguler(idTugas: string): boolean {
  return /^T\d+$/.test(idTugas);
}

// ---------------------------------------------------------------------------
// Generator
// ---------------------------------------------------------------------------

/** 48 mata kuliah: 4 per kelas, id MK001..MK048 sesuai urutan kelas. */
export function buatDaftarMataKuliah(
  kelasUrut: readonly KelasRow[],
): MataKuliahSeed[] {
  const hasil: MataKuliahSeed[] = [];
  let nomor = 0;

  for (const k of kelasUrut) {
    const daftar = KURSUS_PER_BIDANG[k.bidang];
    if (!daftar || daftar.length !== 4) {
      throw new Error(
        `Bidang "${k.bidang}" (kelas ${k.id_kelas}) belum punya 4 mata kuliah dummy.`,
      );
    }
    for (const kursus of daftar) {
      nomor++;
      hasil.push({
        id_mk: `MK${kodeUrut(nomor)}`,
        id_kelas: k.id_kelas,
        kode_mk: kursus.kode,
        nama_mk: kursus.nama,
        sks: kursus.sks,
      });
    }
  }

  return hasil;
}

/** 252 mahasiswa dummy: 21 per kelas, id M001..M252, email @remindu.test. */
export function buatDaftarMahasiswa(
  kelasUrut: readonly KelasRow[],
): MahasiswaSeed[] {
  const hasil: MahasiswaSeed[] = [];
  let nomor = 0;

  for (const k of kelasUrut) {
    for (let lokal = 0; lokal < MAHASISWA_PER_KELAS; lokal++) {
      const i = nomor;
      nomor++;

      const namaDepan =
        NAMA_DEPAN[Math.floor(i / NAMA_BELAKANG.length) % NAMA_DEPAN.length];
      const namaBelakang = NAMA_BELAKANG[i % NAMA_BELAKANG.length];
      const kode = kodeUrut(nomor);
      const idMahasiswa = `M${kode}`;

      hasil.push({
        id_mahasiswa: idMahasiswa,
        id_kelas: k.id_kelas,
        nama:
          NAMA_KHUSUS_MAHASISWA[idMahasiswa] ?? `${namaDepan} ${namaBelakang}`,
        email: `mhs${kode}@${DOMAIN_EMAIL_DUMMY}`,
      });
    }
  }

  return hasil;
}

/**
 * Detail 233 tugas: id_mk bergiliran di antara 4 mata kuliah kelasnya;
 * judul "<Jenis> <Topik>" unik di dalam satu kelas.
 */
export function buatDaftarTugasDetail(
  kelasUrut: readonly KelasRow[],
  tugas: readonly TugasRow[],
  mataKuliah: readonly MataKuliahSeed[],
): TugasDetailSeed[] {
  const mkPerKelas = new Map<string, MataKuliahSeed[]>();
  for (const mk of mataKuliah) {
    const daftar = mkPerKelas.get(mk.id_kelas) ?? [];
    daftar.push(mk);
    mkPerKelas.set(mk.id_kelas, daftar);
  }
  for (const daftar of mkPerKelas.values()) {
    daftar.sort((a, b) => a.id_mk.localeCompare(b.id_mk));
  }

  const tugasPerKelas = new Map<string, TugasRow[]>();
  for (const t of tugas) {
    const daftar = tugasPerKelas.get(t.id_kelas) ?? [];
    daftar.push(t);
    tugasPerKelas.set(t.id_kelas, daftar);
  }

  const hasil: TugasDetailSeed[] = [];

  for (const k of kelasUrut) {
    const daftarTugas = (tugasPerKelas.get(k.id_kelas) ?? [])
      .slice()
      .sort((a, b) => bandingkanTugas(a.id_tugas, b.id_tugas));
    const daftarMk = mkPerKelas.get(k.id_kelas) ?? [];
    const topik = TOPIK_PER_BIDANG[k.bidang];

    if (daftarMk.length === 0) {
      throw new Error(`Kelas ${k.id_kelas} belum punya mata kuliah.`);
    }
    if (!topik || topik.length === 0) {
      throw new Error(`Bidang "${k.bidang}" belum punya daftar topik.`);
    }

    const judulTerpakai = new Set<string>();

    daftarTugas.forEach((t, idx) => {
      const mk = daftarMk[idx % daftarMk.length];

      let judul: string | null = null;
      for (let coba = 0; coba < topik.length; coba++) {
        const calon = `${t.jenis} ${topik[(idx + coba) % topik.length]}`;
        if (!judulTerpakai.has(calon)) {
          judul = calon;
          break;
        }
      }
      if (!judul) {
        throw new Error(
          `Tidak bisa membuat judul unik untuk ${t.id_tugas} di kelas ${k.id_kelas}.`,
        );
      }
      judulTerpakai.add(judul);

      hasil.push({ id_tugas: t.id_tugas, id_mk: mk.id_mk, judul });
    });
  }

  return hasil;
}

/**
 * Relasi 4.830 penugasan reguler (Axxxxxx) ke 252 mahasiswa.
 *
 * Setiap tugas reguler punya tepat 21 penugasan dan kelasnya punya 21 mahasiswa,
 * jadi pemetaan selalu satu-satu (bijection) dengan rotasi deterministik per tugas.
 * Penugasan uji P-xx tidak pernah dipetakan.
 */
export function buatDaftarPenugasanMahasiswa(
  tugas: readonly TugasRow[],
  penugasan: readonly PenugasanRow[],
  mahasiswa: readonly MahasiswaSeed[],
): PenugasanMahasiswaSeed[] {
  const petaTugas = new Map(tugas.map((t) => [t.id_tugas, t]));

  const tugasRegulerUrut = tugas
    .filter((t) => tugasReguler(t.id_tugas))
    .slice()
    .sort((a, b) => bandingkanTugas(a.id_tugas, b.id_tugas));

  const penugasanPerTugas = new Map<string, string[]>();
  for (const p of penugasan) {
    if (!/^A\d+$/.test(p.id_penugasan)) continue;

    const t = petaTugas.get(p.id_tugas);
    if (!t) {
      throw new Error(
        `Penugasan ${p.id_penugasan} merujuk tugas ${p.id_tugas} yang tidak ada.`,
      );
    }
    if (!tugasReguler(t.id_tugas)) {
      throw new Error(
        `Penugasan reguler ${p.id_penugasan} terhubung ke tugas non-reguler ${t.id_tugas}.`,
      );
    }

    const daftar = penugasanPerTugas.get(t.id_tugas) ?? [];
    daftar.push(p.id_penugasan);
    penugasanPerTugas.set(t.id_tugas, daftar);
  }

  const mahasiswaPerKelas = new Map<string, string[]>();
  for (const m of mahasiswa) {
    const daftar = mahasiswaPerKelas.get(m.id_kelas) ?? [];
    daftar.push(m.id_mahasiswa);
    mahasiswaPerKelas.set(m.id_kelas, daftar);
  }
  for (const daftar of mahasiswaPerKelas.values()) {
    daftar.sort((a, b) => a.localeCompare(b));
  }

  const pasanganTerpakai = new Set<string>();
  const hasil: PenugasanMahasiswaSeed[] = [];

  tugasRegulerUrut.forEach((t, idxTugas) => {
    const daftarPenugasan = (penugasanPerTugas.get(t.id_tugas) ?? [])
      .slice()
      .sort((a, b) => a.localeCompare(b));
    const daftarMahasiswa = mahasiswaPerKelas.get(t.id_kelas) ?? [];

    if (daftarPenugasan.length === 0) {
      throw new Error(`Tugas ${t.id_tugas} tidak punya penugasan reguler.`);
    }
    if (daftarPenugasan.length > daftarMahasiswa.length) {
      throw new Error(
        `Tugas ${t.id_tugas} punya ${daftarPenugasan.length} penugasan, ` +
          `melebihi ${daftarMahasiswa.length} mahasiswa di kelas ${t.id_kelas}.`,
      );
    }

    const rotasi = idxTugas % daftarMahasiswa.length;

    daftarPenugasan.forEach((idPenugasan, j) => {
      const idMahasiswa = daftarMahasiswa[(j + rotasi) % daftarMahasiswa.length];
      const pasangan = `${idMahasiswa}|${t.id_tugas}`;
      if (pasanganTerpakai.has(pasangan)) {
        throw new Error(
          `Duplikat: mahasiswa ${idMahasiswa} mendapat tugas ${t.id_tugas} dua kali.`,
        );
      }
      pasanganTerpakai.add(pasangan);

      hasil.push({
        id_penugasan: idPenugasan,
        id_mahasiswa: idMahasiswa,
        id_tugas: t.id_tugas,
      });
    });
  });

  return hasil;
}
