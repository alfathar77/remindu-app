import Link from "next/link";

import {
  keteranganPengumpulan,
  keteranganSisaWaktu,
  type TugasDiproses,
} from "@/lib/status-tugas";
import { formatTanggalJam } from "@/lib/waktu";

import {
  aksenKiriTugas,
  nadaWaktuTugas,
  StatusTugasBadge,
} from "./StatusTugasBadge";

/** Kartu satu tugas untuk halaman daftar tugas. */
export function KartuTugas({
  tugas,
  now,
}: {
  tugas: TugasDiproses;
  now: Date;
}) {
  const hrefDetail = `/dashboard/tugas/${encodeURIComponent(tugas.idPenugasan)}`;
  const sisaWaktu = keteranganSisaWaktu(tugas, now);
  const keteranganKumpul = keteranganPengumpulan(tugas);

  return (
    <article
      className={`rounded-kartu border border-garis border-l-4 ${aksenKiriTugas(tugas)} bg-white p-4 shadow-kartu sm:p-5`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusTugasBadge tugas={tugas} />
            <span className="inline-flex items-center rounded-kontrol border border-garis bg-bakrie-latar px-2 py-0.5 text-xs font-semibold leading-5 text-tinta-lembut">
              {tugas.jenis}
            </span>
          </div>

          <h2 className="mt-2 text-base font-bold leading-snug text-tinta sm:text-lg">
            <Link
              href={hrefDetail}
              className="rounded-kontrol underline-offset-2 hover:text-bakrie-primer hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
            >
              {tugas.judul}
            </Link>
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-tinta-lembut">
            <span className="font-semibold text-tinta">{tugas.kodeMk}</span> ·{" "}
            {tugas.namaMk} · {tugas.sks} SKS
          </p>
        </div>

        <Link
          href={hrefDetail}
          className="inline-flex shrink-0 items-center justify-center rounded-kontrol border border-bakrie-primer/40 bg-white px-3 py-1.5 text-xs font-bold text-bakrie-primer transition-colors hover:bg-bakrie-primer hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
        >
          Lihat detail
        </Link>
      </div>

      <dl className="mt-4 grid gap-3 border-t border-garis pt-3 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
            Tenggat
          </dt>
          <dd className="mt-1 font-semibold text-tinta">
            {formatTanggalJam(tugas.tenggat)}
          </dd>
          {sisaWaktu ? (
            <p className={`mt-0.5 text-xs ${nadaWaktuTugas(tugas)}`}>
              {sisaWaktu}
            </p>
          ) : null}
        </div>

        <div>
          <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
            Estimasi pengerjaan
          </dt>
          <dd className="mt-1 font-semibold text-tinta">
            {tugas.estimasiJam} jam
          </dd>
        </div>

        <div>
          <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
            Pengumpulan
          </dt>
          {tugas.waktuKumpul ? (
            <>
              <dd className="mt-1 font-semibold text-tinta">
                {formatTanggalJam(tugas.waktuKumpul)}
              </dd>
              {keteranganKumpul ? (
                <p className={`mt-0.5 text-xs ${nadaWaktuTugas(tugas)}`}>
                  {keteranganKumpul}
                </p>
              ) : null}
            </>
          ) : (
            <dd className="mt-1 font-semibold text-tinta-lembut">
              Belum ada unggahan Berhasil
            </dd>
          )}
        </div>
      </dl>
    </article>
  );
}
