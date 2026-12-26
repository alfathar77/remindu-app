import {
  LABEL_JENIS_PENGINGAT,
  type JenisPengingat,
} from "@/lib/notifikasi/jenis";

const KELAS: Record<JenisPengingat, string> = {
  H3: "border-modul-oranye/80 bg-modul-oranye/25 text-tinta",
  H1: "border-bakrie-primer bg-bakrie-primer text-white",
};

const KELAS_TITIK: Record<JenisPengingat, string> = {
  H3: "bg-modul-oranye",
  H1: "bg-white",
};

/** Badge jenis pengingat otomatis: "Pengingat H-3" / "Pengingat H-1". */
export function BadgeJenisPengingat({
  jenis,
  denganAwalan = true,
}: {
  jenis: JenisPengingat;
  denganAwalan?: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-kontrol border px-2 py-0.5 text-xs font-bold leading-5 ${KELAS[jenis]}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${KELAS_TITIK[jenis]}`}
      />
      {denganAwalan ? "Pengingat " : ""}
      {LABEL_JENIS_PENGINGAT[jenis]}
    </span>
  );
}
