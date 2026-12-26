/** Kartu pesan kesalahan aman untuk halaman data (tanpa detail sensitif). */
export function KartuKesalahanData({
  judul = "Data tugas belum dapat dimuat",
  pesan,
}: {
  judul?: string;
  pesan: string;
}) {
  return (
    <section
      role="alert"
      className="rounded-kartu border border-garis border-l-4 border-l-modul-merah bg-white p-5 shadow-kartu"
    >
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-bakrie-primer">
        Kendala server
      </p>
      <h2 className="mt-1 text-lg font-bold text-tinta">{judul}</h2>
      <p className="mt-2 text-sm leading-relaxed text-tinta-lembut">
        Terjadi kendala saat memuat data di server. Coba muat ulang halaman
        beberapa saat lagi.
      </p>
      {pesan ? (
        <p className="mt-2 break-words text-xs leading-relaxed text-bakrie-maroon">
          {pesan}
        </p>
      ) : null}
    </section>
  );
}
