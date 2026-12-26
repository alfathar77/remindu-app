import { Suspense, type ReactNode } from "react";

import { HeaderPengguna } from "@/components/HeaderPengguna";
import { getMahasiswaSaatIni } from "@/lib/auth";

/**
 * Kerangka area mahasiswa.
 *
 * Header membaca sesi di dalam <Suspense> sendiri. Pemeriksaan wajib-login
 * dilakukan di masing-masing halaman (di dalam <Suspense> halaman) lewat
 * `wajibMahasiswa()`, sehingga redirect tidak memblokir kerangka halaman dan
 * tetap kompatibel dengan Cache Components.
 */
export default function LayoutRuangMahasiswa({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <Suspense fallback={<KerangkaHeaderPengguna />}>
        <HeaderPenggunaAktif />
      </Suspense>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:py-10">
        {children}
      </main>

      <footer className="border-t border-garis bg-white/70">
        <p className="mx-auto w-full max-w-5xl px-4 py-4 text-xs leading-relaxed text-tinta-lembut sm:px-6">
          <strong className="font-semibold text-tinta">
            RemindU Prototipe
          </strong>{" "}
          — data simulasi untuk tugas kuliah, bukan portal resmi Universitas
          Bakrie.
        </p>
      </footer>
    </div>
  );
}

async function HeaderPenggunaAktif() {
  const mahasiswa = await getMahasiswaSaatIni();
  if (!mahasiswa) return <KerangkaHeaderPengguna />;
  return <HeaderPengguna mahasiswa={mahasiswa} />;
}

function KerangkaHeaderPengguna() {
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
            <p className="hidden text-xs text-white/85 sm:block">
              Ruang mahasiswa · Data simulasi
            </p>
          </div>
        </div>
        <p className="sr-only" role="status">
          Memuat sesi…
        </p>
        <span
          aria-hidden="true"
          className="h-7 w-20 animate-pulse rounded-kontrol bg-white/20"
        />
      </div>
      <div
        aria-hidden="true"
        className="h-11 border-t border-white/20 bg-bakrie-primer-gelap"
      />
    </header>
  );
}
