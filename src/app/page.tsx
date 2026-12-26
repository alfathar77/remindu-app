import Link from "next/link";

export const metadata = {
  title: {
    absolute: "RemindU — Pengingat Tugas Mahasiswa (Prototipe)",
  },
  description:
    "RemindU membantu mahasiswa memantau tenggat tugas, menerima pengingat H-3 dan H-1, serta mengumpulkan tugas. Prototipe dengan data simulasi.",
};

const FITUR = [
  {
    judul: "Pengingat otomatis H-3 & H-1",
    isi: "Pengingat dalam aplikasi dibuat saat sisa waktu menuju tenggat 24–72 jam (H-3) dan ≤24 jam (H-1), khusus tugas yang belum dikumpulkan.",
    aksen: "border-l-modul-oranye",
    label: "H-3",
    warnaLabel: "border-modul-oranye/80 bg-modul-oranye/25 text-tinta",
  },
  {
    judul: "Pengingat Telegram",
    isi: "Tautkan akun lewat kode sekali pakai, lalu pengingat dikirim juga ke Telegram. Status kirim tiap kanal tercatat transparan.",
    aksen: "border-l-modul-biru",
    label: "Telegram",
    warnaLabel: "border-modul-biru/80 bg-modul-biru/15 text-tinta",
  },
  {
    judul: "Kumpulkan tugas",
    isi: "Unggah berkas dari halaman detail tugas (maks. 2 MB). Status pengumpulan tercatat: tepat waktu, terlambat dikumpulkan, atau lewat tenggat.",
    aksen: "border-l-modul-hijau",
    label: "Unggah",
    warnaLabel: "border-modul-hijau/80 bg-modul-hijau/20 text-tinta",
  },
  {
    judul: "Ruang dosen",
    isi: "Akun dosen demo dapat menerbitkan tugas baru ke kelas yang diampu. Tugas langsung tampil di dashboard mahasiswa kelas tersebut.",
    aksen: "border-l-bakrie-primer",
    label: "Dosen",
    warnaLabel: "border-bakrie-primer/40 bg-bakrie-primer/10 text-bakrie-maroon",
  },
] as const;

const LANGKAH = [
  {
    nomor: "1",
    judul: "Masuk dengan akun demo",
    isi: "Pilih akun mahasiswa atau dosen yang tersedia di halaman masuk. Semua akun memakai sandi demo yang sama.",
  },
  {
    nomor: "2",
    judul: "Pantau tugas & pengingat",
    isi: "Dashboard menampilkan ringkasan tugas, pengingat H-3/H-1, dan daftar tugas yang perlu ditindaklanjuti.",
  },
  {
    nomor: "3",
    judul: "Kumpulkan atau terbitkan tugas",
    isi: "Mahasiswa mengunggah berkas di halaman detail tugas; dosen menerbitkan tugas baru untuk kelas yang diampu.",
  },
] as const;

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-bakrie-latar">
      <header className="border-b-4 border-bakrie-primer-gelap bg-bakrie-primer text-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-kartu bg-white text-xl font-extrabold leading-none text-bakrie-primer"
            >
              R
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-xl font-bold tracking-tight">RemindU</p>
              <p className="hidden text-xs text-white/85 sm:block">
                Pengingat tugas mahasiswa
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="rounded-kontrol border border-white/50 bg-white/10 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-white">
              Prototipe
            </span>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-kontrol bg-white px-4 py-2 text-sm font-bold text-bakrie-primer transition-colors hover:bg-bakrie-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Masuk
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-bakrie-latar-login text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rotate-12 border-[10px] border-bakrie-primer/50"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-20 h-64 w-64 -rotate-6 border-[10px] border-modul-biru/20"
          />

          <div className="relative mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-center">
            <div>
              <p className="inline-flex items-center rounded-kontrol border border-modul-kuning/70 bg-modul-kuning/15 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.14em] text-modul-kuning">
                Prototipe · Data simulasi
              </p>
              <h1 className="mt-4 max-w-2xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                Kumpulkan tugas tepat waktu, tenggat tidak lagi terlewat.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                RemindU adalah prototipe aplikasi e-learning mahasiswa:
                pengingat tugas otomatis H-3 dan H-1, pengumpulan tugas dari
                halaman detail, integrasi Telegram, dan ruang dosen untuk
                menerbitkan tugas ke kelas.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-kontrol bg-white px-6 py-3 text-base font-bold text-bakrie-primer transition-colors hover:bg-bakrie-panel focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Masuk
                </Link>
                <a
                  href="#fitur"
                  className="inline-flex items-center justify-center rounded-kontrol border border-white/60 bg-white/5 px-6 py-3 text-base font-bold text-white transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  Lihat fitur
                </a>
              </div>
              <p className="mt-4 text-sm text-white/75">
                Sandi semua akun demo:{" "}
                <code className="rounded-kontrol bg-white/10 px-1.5 py-0.5 font-mono text-xs font-bold text-white">
                  RemindU-Demo-2026
                </code>
              </p>
            </div>

            {/* Contoh kartu pengingat (statis) */}
            <div className="rounded-kartu border border-white/15 bg-white p-4 text-tinta shadow-kartu sm:p-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
                Contoh tampilan pengingat
              </p>
              <div className="mt-3 space-y-3">
                <div className="rounded-kartu border border-garis border-l-4 border-l-bakrie-primer bg-bakrie-latar p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-kontrol border border-bakrie-primer bg-bakrie-primer px-2 py-0.5 text-xs font-bold leading-5 text-white">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-white"
                      />
                      Pengingat H-1
                    </span>
                    <span className="text-xs font-semibold text-tinta-lembut">
                      Dalam aplikasi · Terkirim
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-bold leading-snug text-tinta">
                    Latihan Tren Penjualan
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-tinta-lembut">
                    DATA104 · Statistika Terapan — sisa 1 hari menuju tenggat.
                  </p>
                </div>
                <div className="rounded-kartu border border-garis border-l-4 border-l-modul-oranye bg-bakrie-latar p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-kontrol border border-modul-oranye/80 bg-modul-oranye/25 px-2 py-0.5 text-xs font-bold leading-5 text-tinta">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-modul-oranye"
                      />
                      Pengingat H-3
                    </span>
                    <span className="text-xs font-semibold text-tinta-lembut">
                      Telegram · Terkirim
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-bold leading-snug text-tinta">
                    Laporan Analisis Pasar
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-tinta-lembut">
                    BISN103 · Pemasaran Digital — sisa 3 hari menuju tenggat.
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-tinta-lembut">
                Ilustrasi antarmuka dengan data simulasi.
              </p>
            </div>
          </div>
        </section>

        {/* Fitur */}
        <section
          id="fitur"
          aria-labelledby="judul-fitur"
          className="mx-auto w-full max-w-6xl scroll-mt-4 px-4 py-14 sm:px-6 sm:py-16"
        >
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-bakrie-primer">
            Fitur utama
          </p>
          <h2
            id="judul-fitur"
            className="mt-1 max-w-2xl text-2xl font-bold tracking-tight text-tinta sm:text-3xl"
          >
            Semua yang dibutuhkan agar tugas tidak terlewat
          </h2>
          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            {FITUR.map((fitur) => (
              <article
                key={fitur.judul}
                className={`rounded-kartu border border-garis border-l-4 ${fitur.aksen} bg-white p-5 shadow-kartu`}
              >
                <span
                  className={`inline-flex items-center rounded-kontrol border px-2 py-0.5 text-xs font-bold leading-5 ${fitur.warnaLabel}`}
                >
                  {fitur.label}
                </span>
                <h3 className="mt-3 text-lg font-bold leading-snug text-tinta">
                  {fitur.judul}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-tinta-lembut">
                  {fitur.isi}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Langkah + akun demo */}
        <section
          aria-labelledby="judul-cara-kerja"
          className="border-y border-garis bg-bakrie-panel/60"
        >
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-bakrie-primer">
                Cara kerja
              </p>
              <h2
                id="judul-cara-kerja"
                className="mt-1 text-2xl font-bold tracking-tight text-tinta sm:text-3xl"
              >
                Tiga langkah mencoba prototipe
              </h2>
              <ol className="mt-6 space-y-4">
                {LANGKAH.map((langkah) => (
                  <li
                    key={langkah.nomor}
                    className="flex gap-4 rounded-kartu border border-garis bg-white p-4 shadow-kartu"
                  >
                    <span
                      aria-hidden="true"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-kartu bg-bakrie-primer text-base font-bold text-white"
                    >
                      {langkah.nomor}
                    </span>
                    <div>
                      <p className="text-base font-bold text-tinta">
                        {langkah.judul}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-tinta-lembut">
                        {langkah.isi}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <aside
              aria-labelledby="judul-akun-demo"
              className="self-start rounded-kartu border border-garis border-l-4 border-l-modul-biru bg-white p-5 shadow-kartu sm:p-6"
            >
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
                Coba sekarang
              </p>
              <h2
                id="judul-akun-demo"
                className="mt-0.5 text-xl font-bold text-tinta"
              >
                Akun demo
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-tinta-lembut">
                Semua akun memakai sandi{" "}
                <code className="break-all rounded-kontrol bg-bakrie-panel px-1.5 py-0.5 font-mono text-xs font-bold text-bakrie-primer">
                  RemindU-Demo-2026
                </code>
                .
              </p>

              <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                Mahasiswa
              </p>
              <ul className="mt-1.5 space-y-1 text-sm text-tinta">
                <li>
                  <code className="break-all font-mono text-xs font-semibold">
                    mhs001@remindu.test
                  </code>{" "}
                  <span className="text-tinta-lembut">(Data A)</span>
                </li>
                <li>
                  <code className="break-all font-mono text-xs font-semibold">
                    mhs064@remindu.test
                  </code>{" "}
                  <span className="text-tinta-lembut">(Data D)</span>
                </li>
                <li>
                  <code className="break-all font-mono text-xs font-semibold">
                    mhs067@remindu.test
                  </code>{" "}
                  <span className="text-tinta-lembut">(Data D)</span>
                </li>
              </ul>

              <p className="mt-4 text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                Dosen
              </p>
              <ul className="mt-1.5 space-y-1 text-sm text-tinta">
                <li>
                  <code className="break-all font-mono text-xs font-semibold">
                    dosen.data@remindu.test
                  </code>{" "}
                  <span className="text-tinta-lembut">(Data A–D)</span>
                </li>
                <li>
                  <code className="break-all font-mono text-xs font-semibold">
                    dosen.bisnis@remindu.test
                  </code>{" "}
                  <span className="text-tinta-lembut">(Bisnis A–D)</span>
                </li>
                <li>
                  <code className="break-all font-mono text-xs font-semibold">
                    dosen.teknologi@remindu.test
                  </code>{" "}
                  <span className="text-tinta-lembut">(Teknologi A–D)</span>
                </li>
              </ul>

              <Link
                href="/login"
                className="mt-5 inline-flex w-full items-center justify-center rounded-kontrol bg-bakrie-primer px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
              >
                Masuk ke RemindU
              </Link>
            </aside>
          </div>
        </section>
      </main>

      <footer className="border-t border-garis bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-5 text-xs leading-relaxed text-tinta-lembut sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            <strong className="font-semibold text-tinta">
              RemindU Prototipe
            </strong>{" "}
            — data simulasi untuk tugas kuliah.
          </p>
          <p>
            Bukan portal resmi Universitas Bakrie. Semua akun dan data di sini
            adalah data simulasi.
          </p>
        </div>
      </footer>
    </div>
  );
}
