import { LogoBakrie } from "./LogoBakrie";

/**
 * Header merah RemindU dengan logo Universitas Bakrie dan penanda "MVP".
 * Dipakai di halaman publik/diagnostik; halaman berpengguna memakai header yang sama.
 */
export function BrandHeader() {
  return (
    <header className="border-b-4 border-bakrie-primer-gelap bg-bakrie-primer text-white">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <LogoBakrie />
          <div className="min-w-0 leading-tight">
            <p className="text-lg font-bold tracking-tight">RemindU</p>
            <p className="text-xs text-white/85">
              Pengingat tugas mahasiswa · Data simulasi
            </p>
          </div>
        </div>
        <span className="shrink-0 rounded-kontrol border border-white/50 bg-white/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-white">
          MVP
        </span>
      </div>
    </header>
  );
}
