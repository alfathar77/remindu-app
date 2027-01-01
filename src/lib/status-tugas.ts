/**
 * Logika murni status tugas mahasiswa (tanpa akses database/waktu sistem).
 *
 * Semua fungsi menerima `now` dari pemanggil (server memakai `getNow()`), jadi
 * status selalu dihitung "as-of" waktu aplikasi dan mudah diuji terpisah.
 */

export const MS_SEHARI = 24 * 60 * 60 * 1000;
/** Tugas belum dikumpulkan dianggap "kritis" bila sisa waktu <= 24 jam. */
export const BATAS_KRITIS_MS = MS_SEHARI;
/** Tugas belum dikumpulkan dianggap "mendesak" bila sisa waktu <= 3 hari. */
export const BATAS_MENDESAK_MS = 3 * MS_SEHARI;

export type StatusTugas =
  | "tepat_waktu"
  | "terlambat_dikumpulkan"
  | "lewat_tenggat"
  | "belum_dikumpulkan";

export type UrgensiTugas = "kritis" | "mendesak" | "normal";

export type TugasDasar = {
  idPenugasan: string;
  idTugas: string;
  idMk: string;
  kodeMk: string;
  namaMk: string;
  sks: number;
  jenis: string;
  judul: string;
  waktuTerbit: Date;
  tenggat: Date;
  estimasiJam: number;
};

export type PengumpulanMentah = {
  idUnggah: string;
  idPenugasan: string;
  waktuUnggah: Date;
  hasil: string;
};

export type RiwayatPengumpulan = {
  idUnggah: string;
  waktuUnggah: Date;
  hasil: string;
};

export type TugasDiproses = TugasDasar & {
  status: StatusTugas;
  /** Hanya terisi untuk status `belum_dikumpulkan`. */
  urgensi: UrgensiTugas | null;
  /** Waktu unggah Berhasil pertama yang <= `now`; null bila belum dikumpulkan. */
  waktuKumpul: Date | null;
  /** Riwayat pengumpulan (semua hasil) yang <= `now`, urut kronologis. */
  riwayat: RiwayatPengumpulan[];
};

export const LABEL_STATUS_TUGAS: Record<StatusTugas, string> = {
  tepat_waktu: "Tepat waktu",
  terlambat_dikumpulkan: "Terlambat dikumpulkan",
  lewat_tenggat: "Lewat tenggat",
  belum_dikumpulkan: "Belum dikumpulkan",
};

export const DAFTAR_FILTER_STATUS = [
  "semua",
  "belum",
  "mendesak",
  "lewat",
  "selesai",
] as const;

export type FilterStatus = (typeof DAFTAR_FILTER_STATUS)[number];

export const FILTER_STATUS_BAWAAN: FilterStatus = "semua";

export const LABEL_FILTER_STATUS: Record<FilterStatus, string> = {
  semua: "Semua",
  belum: "Belum dikumpulkan",
  mendesak: "Mendesak ≤3 hari",
  lewat: "Lewat tenggat",
  selesai: "Sudah dikumpulkan",
};

export type RingkasanTugas = {
  total: number;
  sudah: number;
  tepatWaktu: number;
  terlambatDikumpulkan: number;
  belum: number;
  lewatTenggat: number;
  /** Belum dikumpulkan, belum lewat tenggat, sisa <= 3 hari (termasuk kritis). */
  tenggatDekat: number;
  /** Subset `tenggatDekat` dengan sisa <= 24 jam. */
  kritis: number;
};

/**
 * Hitung status setiap tugas as-of `now`.
 *
 * - Hanya tugas yang sudah terbit (`waktu_terbit <= now`) yang diproses.
 * - Pengumpulan dengan `waktu_unggah > now` diabaikan.
 * - "Sudah dikumpulkan" ditentukan oleh baris `Berhasil` paling awal;
 *   baris `Gagal` tetap tercatat di riwayat tetapi tidak menandai selesai.
 */
export function prosesTugasMahasiswa(
  daftarTugas: readonly TugasDasar[],
  daftarPengumpulan: readonly PengumpulanMentah[],
  now: Date,
): TugasDiproses[] {
  const batasMs = now.getTime();

  const riwayatPerPenugasan = new Map<string, RiwayatPengumpulan[]>();
  for (const baris of daftarPengumpulan) {
    if (baris.waktuUnggah.getTime() > batasMs) continue;
    const daftar = riwayatPerPenugasan.get(baris.idPenugasan) ?? [];
    daftar.push({
      idUnggah: baris.idUnggah,
      waktuUnggah: baris.waktuUnggah,
      hasil: baris.hasil,
    });
    riwayatPerPenugasan.set(baris.idPenugasan, daftar);
  }
  for (const daftar of riwayatPerPenugasan.values()) {
    daftar.sort(
      (a, b) =>
        a.waktuUnggah.getTime() - b.waktuUnggah.getTime() ||
        a.idUnggah.localeCompare(b.idUnggah),
    );
  }

  return daftarTugas
    .filter((tugas) => tugas.waktuTerbit.getTime() <= batasMs)
    .map((tugas): TugasDiproses => {
      const riwayat = riwayatPerPenugasan.get(tugas.idPenugasan) ?? [];
      const berhasilPertama = riwayat.find((baris) => baris.hasil === "Berhasil");

      if (berhasilPertama) {
        const status: StatusTugas =
          berhasilPertama.waktuUnggah.getTime() <= tugas.tenggat.getTime()
            ? "tepat_waktu"
            : "terlambat_dikumpulkan";
        return {
          ...tugas,
          status,
          urgensi: null,
          waktuKumpul: berhasilPertama.waktuUnggah,
          riwayat,
        };
      }

      if (tugas.tenggat.getTime() <= batasMs) {
        return {
          ...tugas,
          status: "lewat_tenggat",
          urgensi: null,
          waktuKumpul: null,
          riwayat,
        };
      }

      const sisaMs = tugas.tenggat.getTime() - batasMs;
      const urgensi: UrgensiTugas =
        sisaMs <= BATAS_KRITIS_MS
          ? "kritis"
          : sisaMs <= BATAS_MENDESAK_MS
            ? "mendesak"
            : "normal";

      return {
        ...tugas,
        status: "belum_dikumpulkan",
        urgensi,
        waktuKumpul: null,
        riwayat,
      };
    });
}

export function hitungRingkasanTugas(
  daftar: readonly TugasDiproses[],
): RingkasanTugas {
  const ringkasan: RingkasanTugas = {
    total: daftar.length,
    sudah: 0,
    tepatWaktu: 0,
    terlambatDikumpulkan: 0,
    belum: 0,
    lewatTenggat: 0,
    tenggatDekat: 0,
    kritis: 0,
  };

  for (const tugas of daftar) {
    switch (tugas.status) {
      case "tepat_waktu":
        ringkasan.sudah += 1;
        ringkasan.tepatWaktu += 1;
        break;
      case "terlambat_dikumpulkan":
        ringkasan.sudah += 1;
        ringkasan.terlambatDikumpulkan += 1;
        break;
      case "lewat_tenggat":
        ringkasan.belum += 1;
        ringkasan.lewatTenggat += 1;
        break;
      case "belum_dikumpulkan":
        ringkasan.belum += 1;
        if (tugas.urgensi === "kritis") {
          ringkasan.kritis += 1;
          ringkasan.tenggatDekat += 1;
        } else if (tugas.urgensi === "mendesak") {
          ringkasan.tenggatDekat += 1;
        }
        break;
    }
  }

  return ringkasan;
}

export function normalisasiFilterStatus(nilai: unknown): FilterStatus {
  if (
    typeof nilai === "string" &&
    (DAFTAR_FILTER_STATUS as readonly string[]).includes(nilai)
  ) {
    return nilai as FilterStatus;
  }
  return FILTER_STATUS_BAWAAN;
}

export function cocokFilterStatus(
  tugas: TugasDiproses,
  filter: FilterStatus,
): boolean {
  switch (filter) {
    case "semua":
      return true;
    case "belum":
      return (
        tugas.status === "belum_dikumpulkan" || tugas.status === "lewat_tenggat"
      );
    case "mendesak":
      return (
        tugas.status === "belum_dikumpulkan" &&
        (tugas.urgensi === "kritis" || tugas.urgensi === "mendesak")
      );
    case "lewat":
      return tugas.status === "lewat_tenggat";
    case "selesai":
      return (
        tugas.status === "tepat_waktu" ||
        tugas.status === "terlambat_dikumpulkan"
      );
  }
}

export function hitungJumlahFilterStatus(
  daftar: readonly TugasDiproses[],
): Record<FilterStatus, number> {
  const jumlah: Record<FilterStatus, number> = {
    semua: daftar.length,
    belum: 0,
    mendesak: 0,
    lewat: 0,
    selesai: 0,
  };

  for (const tugas of daftar) {
    if (tugas.status === "belum_dikumpulkan" || tugas.status === "lewat_tenggat") {
      jumlah.belum += 1;
    }
    if (
      tugas.status === "belum_dikumpulkan" &&
      (tugas.urgensi === "kritis" || tugas.urgensi === "mendesak")
    ) {
      jumlah.mendesak += 1;
    }
    if (tugas.status === "lewat_tenggat") jumlah.lewat += 1;
    if (
      tugas.status === "tepat_waktu" ||
      tugas.status === "terlambat_dikumpulkan"
    ) {
      jumlah.selesai += 1;
    }
  }

  return jumlah;
}

export function ambilNilaiTunggal(nilai: string | string[] | undefined): string {
  if (Array.isArray(nilai)) return nilai[0] ?? "";
  return nilai ?? "";
}

/** Rapikan kueri pencarian: spasi berlebih dihilangkan, maksimal 100 karakter. */
export function normalisasiKueri(nilai: string): string {
  return nilai.replace(/\s+/g, " ").trim().slice(0, 100);
}

/** Batasi id mata kuliah dari URL agar tidak dipakai sebagai input sembarang. */
export function normalisasiIdMk(nilai: string): string {
  return nilai.trim().slice(0, 32);
}

export function cocokKueriTugas(tugas: TugasDiproses, kueri: string): boolean {
  const kunci = kueri.trim().toLocaleLowerCase("id-ID");
  if (!kunci) return true;
  return [tugas.judul, tugas.jenis, tugas.kodeMk, tugas.namaMk].some((teks) =>
    teks.toLocaleLowerCase("id-ID").includes(kunci),
  );
}

function tugasBelumDikumpulkan(tugas: TugasDiproses): boolean {
  return (
    tugas.status === "belum_dikumpulkan" || tugas.status === "lewat_tenggat"
  );
}

/**
 * Urutan tampilan daftar:
 * 1) Belum dikumpulkan: lewat tenggat lebih dulu, lalu tenggat terdekat.
 * 2) Sudah dikumpulkan: tenggat terbaru lebih dulu.
 * Semua pengurutan punya tie-breaker id penugasan agar deterministik.
 */
export function urutkanTugas(
  daftar: readonly TugasDiproses[],
): TugasDiproses[] {
  return daftar.slice().sort((a, b) => {
    const aBelum = tugasBelumDikumpulkan(a);
    const bBelum = tugasBelumDikumpulkan(b);
    if (aBelum !== bBelum) return aBelum ? -1 : 1;

    if (aBelum) {
      const aLewat = a.status === "lewat_tenggat";
      const bLewat = b.status === "lewat_tenggat";
      if (aLewat !== bLewat) return aLewat ? -1 : 1;

      const selisih = a.tenggat.getTime() - b.tenggat.getTime();
      if (selisih !== 0) return selisih;
    } else {
      const selisih = b.tenggat.getTime() - a.tenggat.getTime();
      if (selisih !== 0) return selisih;

      const selisihKumpul =
        (b.waktuKumpul?.getTime() ?? 0) - (a.waktuKumpul?.getTime() ?? 0);
      if (selisihKumpul !== 0) return selisihKumpul;
    }

    return a.idPenugasan.localeCompare(b.idPenugasan);
  });
}

export type KriteriaDaftarTugas = {
  status: FilterStatus;
  idMk: string | null;
  kueri: string;
};

export function saringDaftarTugas(
  daftar: readonly TugasDiproses[],
  kriteria: KriteriaDaftarTugas,
): TugasDiproses[] {
  const cocok = daftar.filter(
    (tugas) =>
      cocokFilterStatus(tugas, kriteria.status) &&
      (kriteria.idMk === null || tugas.idMk === kriteria.idMk) &&
      cocokKueriTugas(tugas, kriteria.kueri),
  );
  return urutkanTugas(cocok);
}

export type RingkasMataKuliah = {
  idMk: string;
  kodeMk: string;
  namaMk: string;
};

export function daftarMataKuliahTugas(
  daftar: readonly TugasDiproses[],
): RingkasMataKuliah[] {
  const peta = new Map<string, RingkasMataKuliah>();
  for (const tugas of daftar) {
    if (!peta.has(tugas.idMk)) {
      peta.set(tugas.idMk, {
        idMk: tugas.idMk,
        kodeMk: tugas.kodeMk,
        namaMk: tugas.namaMk,
      });
    }
  }
  return [...peta.values()].sort((a, b) => a.kodeMk.localeCompare(b.kodeMk));
}

/** Tugas belum dikumpulkan (lewat tenggat lebih dulu, lalu terdekat). */
export function ambilTugasPerluTindakLanjut(
  daftar: readonly TugasDiproses[],
  maksimal = 5,
): TugasDiproses[] {
  return urutkanTugas(daftar.filter(tugasBelumDikumpulkan)).slice(0, maksimal);
}

/** Tugas yang sudah dikumpulkan, urut waktu kumpul terbaru (as-of now). */
export function ambilPengumpulanTerbaru(
  daftar: readonly TugasDiproses[],
  maksimal = 3,
): TugasDiproses[] {
  const sudah = daftar.filter(
    (tugas): tugas is TugasDiproses & { waktuKumpul: Date } =>
      tugas.waktuKumpul !== null,
  );
  return sudah
    .slice()
    .sort(
      (a, b) =>
        b.waktuKumpul.getTime() - a.waktuKumpul.getTime() ||
        a.idPenugasan.localeCompare(b.idPenugasan),
    )
    .slice(0, maksimal);
}

function formatDurasiMenit(totalMenit: number): string {
  const hari = Math.floor(totalMenit / 1440);
  const jam = Math.floor((totalMenit % 1440) / 60);
  const menit = totalMenit % 60;

  if (hari > 0) {
    return jam > 0 ? `${hari} hari ${jam} jam` : `${hari} hari`;
  }
  if (jam > 0) {
    return menit > 0 ? `${jam} jam ${menit} menit` : `${jam} jam`;
  }
  return `${menit} menit`;
}

/** Contoh: "5 hari 4 jam", "3 jam 15 menit", "1 menit". */
export function formatSisaWaktu(sisaMs: number): string {
  return formatDurasiMenit(Math.max(1, Math.ceil(sisaMs / 60_000)));
}

/** Contoh: "2 hari 3 jam", "1 jam". */
export function formatKeterlambatan(lewatMs: number): string {
  return formatDurasiMenit(Math.max(1, Math.ceil(lewatMs / 60_000)));
}

/** Keterangan relatif tenggat untuk tugas yang belum dikumpulkan; null bila sudah. */
export function keteranganSisaWaktu(
  tugas: TugasDiproses,
  now: Date,
): string | null {
  if (tugas.status === "belum_dikumpulkan") {
    return `Sisa ${formatSisaWaktu(tugas.tenggat.getTime() - now.getTime())}`;
  }
  if (tugas.status === "lewat_tenggat") {
    return `Terlambat ${formatKeterlambatan(now.getTime() - tugas.tenggat.getTime())}`;
  }
  return null;
}

/** Keterangan pengumpulan untuk tugas yang sudah dikumpulkan; null bila belum. */
export function keteranganPengumpulan(
  tugas: TugasDiproses,
): string | null {
  if (!tugas.waktuKumpul) return null;
  if (tugas.status === "tepat_waktu") return "Dikumpulkan tepat waktu";
  if (tugas.status === "terlambat_dikumpulkan") {
    return `Dikumpulkan terlambat ${formatKeterlambatan(
      tugas.waktuKumpul.getTime() - tugas.tenggat.getTime(),
    )}`;
  }
  return null;
}
