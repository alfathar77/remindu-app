import Link from "next/link";

/** Halaman 404 umum untuk alamat yang tidak dikenali. */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col bg-bakrie-latar">
      <header className="border-b-4 border-bakrie-primer-gelap bg-bakrie-primer text-white">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 sm:px-6">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-kartu bg-white text-lg font-extrabold leading-none text-bakrie-primer"
          >
            R
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-lg font-bold tracking-tight">RemindU</p>
            <p className="hidden text-xs text-white/85 sm:block">
              Ruang mahasiswa · Data simulasi
            </p>
          </div>
          <span className="ml-auto shrink-0 rounded-kontrol border border-white/50 bg-white/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-white">
            Prototipe
          </span>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-10 sm:px-6">
        <section className="w-full max-w-xl rounded-kartu border border-garis border-l-4 border-l-bakrie-primer bg-white p-6 shadow-kartu sm:p-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-bakrie-primer">
            Kode 404
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta sm:text-3xl">
            Halaman tidak ditemukan
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-tinta-lembut sm:text-base">
            Alamat yang Anda buka tidak tersedia di RemindU Prototipe. Periksa
            kembali tautan, lalu kembali ke ruang mahasiswa atau halaman masuk.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-kontrol bg-bakrie-primer px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
            >
              Ke beranda
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-kontrol border border-garis bg-white px-4 py-2 text-sm font-bold text-tinta transition-colors hover:border-bakrie-primer/50 hover:bg-bakrie-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
            >
              Halaman masuk
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
