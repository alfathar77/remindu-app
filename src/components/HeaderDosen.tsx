import Link from "next/link";

import type { DosenSesi } from "@/lib/auth";

import { TombolKeluar } from "./TombolKeluar";

/**
 * Header area dosen: brand RemindU, identitas singkat dosen, label Prototipe,
 * dan tombol keluar. Data dosen berasal dari sesi yang sudah diverifikasi.
 */
export function HeaderDosen({ dosen }: { dosen: DosenSesi }) {
  return (
    <header className="border-b-4 border-bakrie-primer-gelap bg-bakrie-primer text-white">
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Link
          href="/dosen"
          className="flex min-w-0 items-center gap-3 rounded-kontrol focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-kartu bg-white text-lg font-extrabold leading-none text-bakrie-primer"
          >
            R
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block text-lg font-bold tracking-tight">
              RemindU
            </span>
            <span className="hidden text-xs text-white/85 sm:block">
              Ruang dosen · Data simulasi
            </span>
          </span>
        </Link>

        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="hidden min-w-0 text-right md:block">
            <p className="truncate text-sm font-bold leading-tight">
              {dosen.nama}
            </p>
            <p className="truncate text-xs text-white/85">
              {dosen.email} · {dosen.idDosen}
            </p>
          </div>
          <span className="shrink-0 rounded-kontrol border border-white/50 bg-white/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-white">
            Prototipe
          </span>
          <TombolKeluar />
        </div>
      </div>
    </header>
  );
}
