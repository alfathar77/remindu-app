import Link from "next/link";

/**
 * 404 di dalam ruang mahasiswa (mis. detail tugas yang tidak ada / bukan milik
 * akun yang login / belum terbit). Tetap memakai header dan footer area mahasiswa.
 */
export default function NotFoundRuangMahasiswa() {
  return (
    <div className="mx-auto max-w-2xl">
      <section className="rounded-kartu border border-garis border-l-4 border-l-bakrie-primer bg-white p-6 shadow-kartu sm:p-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-bakrie-primer">
          Kode 404
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta sm:text-3xl">
          Tugas tidak ditemukan
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta-lembut sm:text-base">
          Tugas atau halaman ini tidak tersedia untuk akun Anda, sudah dihapus,
          atau belum diterbitkan. Detail tugas hanya bisa dibuka untuk tugas
          milik akun yang sedang masuk.
        </p>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Link
            href="/dashboard/tugas"
            className="inline-flex items-center justify-center rounded-kontrol bg-bakrie-primer px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
          >
            Buka daftar tugas
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-kontrol border border-garis bg-white px-4 py-2 text-sm font-bold text-tinta transition-colors hover:border-bakrie-primer/50 hover:bg-bakrie-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
          >
            Kembali ke beranda
          </Link>
        </div>
      </section>
    </div>
  );
}
