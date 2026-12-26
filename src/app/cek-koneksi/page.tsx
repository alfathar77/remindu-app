import { Suspense } from "react";

import { BrandHeader } from "@/components/BrandHeader";

import { HasilCekKoneksi, KerangkaCekKoneksi } from "./hasil-cek-koneksi";

export const metadata = {
  title: "Cek Koneksi",
};

export default function CekKoneksiPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <BrandHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 lg:py-10">
        <div className="mb-6 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-bakrie-primer">
            Tahap 1 · Diagnostik
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta sm:text-3xl">
            Cek Koneksi Database
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-tinta-lembut sm:text-base">
            Halaman ini hanya membaca. Isinya: status koneksi ke Neon Postgres,
            jumlah baris enam tabel di schema{" "}
            <code className="rounded-kontrol bg-bakrie-panel px-1.5 py-0.5 font-mono text-[0.85em] text-tinta">
              remindu
            </code>
            , dan waktu yang dipakai aplikasi untuk demo.
          </p>
        </div>

        <Suspense fallback={<KerangkaCekKoneksi />}>
          <HasilCekKoneksi />
        </Suspense>
      </main>

      <footer className="border-t border-garis bg-white/70">
        <p className="mx-auto w-full max-w-5xl px-4 py-4 text-xs leading-relaxed text-tinta-lembut sm:px-6">
          <strong className="font-semibold text-tinta">RemindU Prototipe</strong>{" "}
          — data simulasi untuk tugas kuliah, bukan portal resmi Universitas
          Bakrie.
        </p>
      </footer>
    </div>
  );
}
