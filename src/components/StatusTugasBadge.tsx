import {
  LABEL_STATUS_TUGAS,
  type StatusTugas,
  type TugasDiproses,
} from "@/lib/status-tugas";

const KELAS_DASAR =
  "inline-flex items-center gap-1.5 rounded-kontrol border px-2 py-0.5 text-xs font-bold leading-5";

const KELAS_STATUS: Record<StatusTugas, string> = {
  tepat_waktu: "border-modul-hijau/80 bg-modul-hijau/20 text-tinta",
  terlambat_dikumpulkan: "border-modul-kuning bg-modul-kuning/30 text-tinta",
  lewat_tenggat: "border-modul-merah bg-modul-merah text-white",
  belum_dikumpulkan: "border-modul-biru/80 bg-modul-biru/15 text-tinta",
};

const KELAS_TITIK: Record<StatusTugas, string> = {
  tepat_waktu: "bg-modul-hijau",
  terlambat_dikumpulkan: "bg-modul-kuning",
  lewat_tenggat: "bg-white",
  belum_dikumpulkan: "bg-modul-biru",
};

/** Badge status tugas + penanda urgensi (kritis/mendesak) bila relevan. */
export function StatusTugasBadge({
  tugas,
}: {
  tugas: Pick<TugasDiproses, "status" | "urgensi">;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className={`${KELAS_DASAR} ${KELAS_STATUS[tugas.status]}`}>
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${KELAS_TITIK[tugas.status]}`}
        />
        {LABEL_STATUS_TUGAS[tugas.status]}
      </span>

      {tugas.status === "belum_dikumpulkan" && tugas.urgensi === "kritis" ? (
        <span className={`${KELAS_DASAR} border-bakrie-primer bg-bakrie-primer text-white`}>
          Kritis ≤24 jam
        </span>
      ) : null}

      {tugas.status === "belum_dikumpulkan" && tugas.urgensi === "mendesak" ? (
        <span className={`${KELAS_DASAR} border-bakrie-maroon/30 bg-modul-oranye/35 text-tinta`}>
          Mendesak ≤3 hari
        </span>
      ) : null}
    </span>
  );
}

/** Warna border kiri kartu sesuai status & urgensi tugas. */
export function aksenKiriTugas(
  tugas: Pick<TugasDiproses, "status" | "urgensi">,
): string {
  switch (tugas.status) {
    case "tepat_waktu":
      return "border-l-modul-hijau";
    case "terlambat_dikumpulkan":
      return "border-l-modul-kuning";
    case "lewat_tenggat":
      return "border-l-modul-merah";
    case "belum_dikumpulkan":
      if (tugas.urgensi === "kritis") return "border-l-bakrie-primer";
      if (tugas.urgensi === "mendesak") return "border-l-modul-oranye";
      return "border-l-modul-biru";
  }
}

/** Warna teks keterangan waktu (sisa/terlambat/status kumpul). */
export function nadaWaktuTugas(
  tugas: Pick<TugasDiproses, "status" | "urgensi">,
): string {
  if (
    tugas.status === "lewat_tenggat" ||
    (tugas.status === "belum_dikumpulkan" && tugas.urgensi === "kritis")
  ) {
    return "font-semibold text-bakrie-primer";
  }
  if (
    tugas.status === "belum_dikumpulkan" &&
    tugas.urgensi === "mendesak"
  ) {
    return "font-semibold text-bakrie-maroon";
  }
  return "text-tinta-lembut";
}
