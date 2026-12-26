/**
 * Header merah RemindU dengan penanda "Prototipe".
 * Dipakai di halaman publik/diagnostik; halaman berpengguna memakai header yang sama.
 */
export function BrandHeader() {
  return (
    <header className="border-b-4 border-bakrie-primer-gelap bg-bakrie-primer text-white">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-kartu bg-white text-lg font-extrabold leading-none text-bakrie-primer"
          >
            R
          </span>
          <div className="leading-tight">
            <p className="text-lg font-bold tracking-tight">RemindU</p>
            <p className="text-xs text-white/85">
              Pengingat tugas mahasiswa · Data simulasi
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-kontrol border border-white/50 bg-white/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-white">
          Prototipe
        </span>
      </div>
    </header>
  );
}
