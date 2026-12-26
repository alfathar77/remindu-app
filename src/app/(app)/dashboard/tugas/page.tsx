import Link from "next/link";
import { Suspense } from "react";

import { KartuKesalahanData } from "@/components/KartuKesalahanData";
import { KartuTugas } from "@/components/KartuTugas";
import { wajibMahasiswa } from "@/lib/auth";
import { pesanErrorAman } from "@/lib/errors";
import {
  ambilNilaiTunggal,
  cocokFilterStatus,
  DAFTAR_FILTER_STATUS,
  daftarMataKuliahTugas,
  hitungJumlahFilterStatus,
  LABEL_FILTER_STATUS,
  normalisasiFilterStatus,
  normalisasiIdMk,
  normalisasiKueri,
  saringDaftarTugas,
  type FilterStatus,
  type TugasDiproses,
} from "@/lib/status-tugas";
import { ambilTugasDiprosesMahasiswa } from "@/lib/tugas";
import {
  formatTanggalJam,
  getNowInfo,
  type InfoWaktu,
} from "@/lib/waktu";

export const metadata = {
  title: "Daftar Tugas",
};

type ParameterCari = Record<string, string | string[] | undefined>;

type NilaiFilterUrl = {
  status: FilterStatus;
  mk: string | null;
  q: string;
};

function hrefDaftarTugas({ status, mk, q }: NilaiFilterUrl): string {
  const parameter = new URLSearchParams();
  if (status !== "semua") parameter.set("status", status);
  if (mk) parameter.set("mk", mk);
  if (q) parameter.set("q", q);
  const kueri = parameter.toString();
  return kueri ? `/dashboard/tugas?${kueri}` : "/dashboard/tugas";
}

export default function DaftarTugasPage({
  searchParams,
}: {
  searchParams: Promise<ParameterCari>;
}) {
  return (
    <Suspense fallback={<KerangkaDaftarTugas />}>
      <IsiDaftarTugas searchParams={searchParams} />
    </Suspense>
  );
}

async function IsiDaftarTugas({
  searchParams,
}: {
  searchParams: Promise<ParameterCari>;
}) {
  const mahasiswa = await wajibMahasiswa();

  let waktu: InfoWaktu;
  try {
    waktu = getNowInfo();
  } catch (error) {
    return (
      <KartuKesalahanData
        judul="Waktu aplikasi tidak valid"
        pesan={pesanErrorAman(error, "APP_NOW tidak valid.")}
      />
    );
  }

  const parameter = await searchParams;
  const status = normalisasiFilterStatus(
    ambilNilaiTunggal(parameter.status),
  );
  const kueri = normalisasiKueri(ambilNilaiTunggal(parameter.q));
  const mkDiminta = normalisasiIdMk(ambilNilaiTunggal(parameter.mk));

  let semuaTugas: TugasDiproses[];
  try {
    semuaTugas = await ambilTugasDiprosesMahasiswa(
      mahasiswa.idMahasiswa,
      waktu.now,
    );
  } catch (error) {
    console.error(
      "[daftar-tugas] Gagal memuat tugas:",
      pesanErrorAman(error, "kesalahan database"),
    );
    return (
      <KartuKesalahanData
        pesan={pesanErrorAman(error, "Gagal terhubung ke database.")}
      />
    );
  }

  const daftarMk = daftarMataKuliahTugas(semuaTugas);
  // Parameter `mk` yang tidak dikenal (atau bukan milik mahasiswa) kembali ke default.
  const idMk =
    mkDiminta && daftarMk.some((mk) => mk.idMk === mkDiminta)
      ? mkDiminta
      : null;
  const mkTerpilih =
    idMk !== null ? (daftarMk.find((mk) => mk.idMk === idMk) ?? null) : null;

  // Jumlah chip status mengikuti konteks MK + pencarian yang sedang aktif.
  const daftarKonteks = saringDaftarTugas(semuaTugas, {
    status: "semua",
    idMk,
    kueri,
  });
  const jumlahStatus = hitungJumlahFilterStatus(daftarKonteks);
  const daftarTampil = daftarKonteks.filter((tugas) =>
    cocokFilterStatus(tugas, status),
  );

  const adaFilter = status !== "semua" || idMk !== null || kueri !== "";
  const labelFilterAktif = [
    status !== "semua" ? LABEL_FILTER_STATUS[status] : null,
    mkTerpilih ? `${mkTerpilih.kodeMk} · ${mkTerpilih.namaMk}` : null,
    kueri ? `Pencarian “${kueri}”` : null,
  ]
    .filter((bagian): bagian is string => bagian !== null)
    .join(" · ");

  return (
    <div className="space-y-6">
      <header className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-bakrie-primer">
          Ruang mahasiswa · Prototipe
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta sm:text-3xl">
          Daftar Tugas
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta-lembut sm:text-base">
          <strong className="font-semibold text-tinta">{mahasiswa.nama}</strong>{" "}
          · {mahasiswa.kelas} ({mahasiswa.bidang}). Data per{" "}
          <strong className="font-semibold text-tinta">
            {formatTanggalJam(waktu.now)}
          </strong>
          {waktu.sumber === "APP_NOW"
            ? " (APP_NOW · simulasi)"
            : " (jam sistem)"}
          .
        </p>
      </header>

      <section aria-label="Filter status tugas" className="space-y-3">
        <h2 className="sr-only">Filter status</h2>
        <ul className="flex flex-wrap gap-2">
          {DAFTAR_FILTER_STATUS.map((nilai) => {
            const aktif = nilai === status;
            return (
              <li key={nilai}>
                <Link
                  href={hrefDaftarTugas({ status: nilai, mk: idMk, q: kueri })}
                  aria-current={aktif ? "true" : undefined}
                  aria-label={`${LABEL_FILTER_STATUS[nilai]}: ${jumlahStatus[nilai]} tugas`}
                  className={`inline-flex items-center gap-1.5 rounded-kontrol border px-3 py-1.5 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer ${
                    aktif
                      ? "border-bakrie-primer bg-bakrie-primer text-white"
                      : "border-garis bg-white text-tinta hover:border-bakrie-primer/50 hover:bg-bakrie-panel"
                  }`}
                >
                  <span>{LABEL_FILTER_STATUS[nilai]}</span>
                  <span
                    aria-hidden="true"
                    className={`inline-flex min-w-5 items-center justify-center rounded-kontrol px-1 py-0.5 text-[11px] font-bold leading-none tabular-nums ${
                      aktif
                        ? "bg-white/20 text-white"
                        : "bg-bakrie-panel text-tinta-lembut"
                    }`}
                  >
                    {jumlahStatus[nilai]}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <form
        key={`${status}|${idMk ?? ""}|${kueri}`}
        method="get"
        action="/dashboard/tugas"
        aria-label="Saring dan cari tugas"
        className="rounded-kartu border border-garis bg-white p-4 shadow-kartu sm:p-5"
      >
        {status !== "semua" ? (
          <input type="hidden" name="status" value={status} />
        ) : null}
        <div className="grid gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_auto] md:items-end">
          <div className="min-w-0">
            <label
              htmlFor="filter-cari"
              className="block text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut"
            >
              Cari tugas
            </label>
            <input
              id="filter-cari"
              name="q"
              type="search"
              defaultValue={kueri}
              maxLength={100}
              placeholder="Judul, jenis, kode, atau nama MK"
              className="mt-1.5 w-full rounded-kontrol border border-garis bg-white px-3 py-2 text-sm text-tinta placeholder:text-tinta-lembut/70 focus:border-bakrie-primer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
            />
          </div>

          <div className="min-w-0">
            <label
              htmlFor="filter-mk"
              className="block text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut"
            >
              Mata kuliah
            </label>
            <select
              id="filter-mk"
              name="mk"
              defaultValue={idMk ?? ""}
              className="mt-1.5 w-full rounded-kontrol border border-garis bg-white px-3 py-2 text-sm text-tinta focus:border-bakrie-primer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
            >
              <option value="">Semua mata kuliah ({daftarMk.length})</option>
              {daftarMk.map((mk) => (
                <option key={mk.idMk} value={mk.idMk}>
                  {mk.kodeMk} · {mk.namaMk}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:justify-end">
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-kontrol bg-bakrie-primer px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
            >
              Terapkan
            </button>
            {adaFilter ? (
              <Link
                href="/dashboard/tugas"
                className="inline-flex items-center justify-center rounded-kontrol border border-bakrie-primer/40 bg-white px-4 py-2 text-sm font-bold text-bakrie-primer transition-colors hover:bg-bakrie-primer hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
              >
                Reset
              </Link>
            ) : null}
          </div>
        </div>
        {adaFilter ? (
          <p className="mt-3 border-t border-garis pt-3 text-xs leading-relaxed text-tinta-lembut">
            Filter aktif:{" "}
            <span className="font-semibold text-tinta">
              {labelFilterAktif}
            </span>
          </p>
        ) : null}
      </form>

      <section aria-labelledby="judul-hasil-daftar-tugas" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2
            id="judul-hasil-daftar-tugas"
            className="text-lg font-bold text-tinta"
          >
            Hasil
          </h2>
          <p className="text-xs text-tinta-lembut">
            Menampilkan{" "}
            <strong className="font-bold text-tinta">
              {daftarTampil.length}
            </strong>{" "}
            dari{" "}
            <strong className="font-bold text-tinta">{semuaTugas.length}</strong>{" "}
            tugas terbit
          </p>
        </div>

        {semuaTugas.length === 0 ? (
          <div className="rounded-kartu border border-dashed border-garis bg-white p-5 text-sm leading-relaxed text-tinta-lembut shadow-kartu">
            <p className="font-bold text-tinta">Belum ada tugas terbit</p>
            <p className="mt-1">
              Tugas yang sudah terbit untuk kelas Anda akan muncul di sini.
              Data per {formatTanggalJam(waktu.now)}.
            </p>
          </div>
        ) : daftarTampil.length === 0 ? (
          <div className="rounded-kartu border border-dashed border-garis bg-white p-5 text-sm leading-relaxed text-tinta-lembut shadow-kartu">
            <p className="font-bold text-tinta">
              Tidak ada tugas yang cocok
            </p>
            <p className="mt-1">
              Tidak ada tugas yang sesuai dengan filter atau pencarian saat
              ini. Coba ubah kata kunci atau pilih status lain.
            </p>
            <Link
              href="/dashboard/tugas"
              className="mt-3 inline-flex items-center justify-center rounded-kontrol border border-bakrie-primer/40 bg-white px-3 py-1.5 text-xs font-bold text-bakrie-primer transition-colors hover:bg-bakrie-primer hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
            >
              Reset filter
            </Link>
          </div>
        ) : (
          <ul className="grid gap-3">
            {daftarTampil.map((tugas) => (
              <li key={tugas.idPenugasan}>
                <KartuTugas tugas={tugas} now={waktu.now} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function KerangkaDaftarTugas() {
  return (
    <div className="space-y-6">
      <p className="sr-only" role="status">
        Memuat daftar tugas…
      </p>
      <div aria-hidden="true" className="space-y-6">
        <div className="space-y-2.5">
          <div className="h-4 w-40 animate-pulse rounded-kontrol bg-bakrie-panel" />
          <div className="h-8 w-56 max-w-full animate-pulse rounded-kartu bg-bakrie-panel" />
          <div className="h-4 w-full max-w-xl animate-pulse rounded-kontrol bg-bakrie-panel" />
        </div>
        <div className="flex flex-wrap gap-2">
          {[0, 1, 2, 3, 4].map((kunci) => (
            <div
              key={kunci}
              className="h-8 w-28 animate-pulse rounded-kontrol bg-bakrie-panel"
            />
          ))}
        </div>
        <div className="h-24 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu" />
        <div className="space-y-3">
          <div className="h-5 w-24 animate-pulse rounded-kontrol bg-bakrie-panel" />
          {[0, 1, 2].map((kunci) => (
            <div
              key={kunci}
              className="h-40 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
