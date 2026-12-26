import Link from "next/link";
import { Suspense } from "react";

import { BadgeJenisPengingat } from "@/components/BadgeJenisPengingat";
import { KartuKesalahanData } from "@/components/KartuKesalahanData";
import {
  aksenKiriTugas,
  nadaWaktuTugas,
  StatusTugasBadge,
} from "@/components/StatusTugasBadge";
import { wajibMahasiswa } from "@/lib/auth";
import { pesanErrorAman } from "@/lib/errors";
import {
  ambilPengingatDashboard,
  type PengingatDashboard,
} from "@/lib/notifikasi/baca";
import {
  ambilPengumpulanTerbaru,
  ambilTugasPerluTindakLanjut,
  hitungRingkasanTugas,
  keteranganPengumpulan,
  keteranganSisaWaktu,
  type TugasDiproses,
} from "@/lib/status-tugas";
import { ambilTugasDiprosesMahasiswa } from "@/lib/tugas";
import {
  formatTanggalJam,
  getNowInfo,
  type InfoWaktu,
} from "@/lib/waktu";

export const metadata = {
  title: "Beranda",
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<KerangkaDashboard />}>
      <IsiDashboard />
    </Suspense>
  );
}

async function IsiDashboard() {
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

  let daftarTugas: TugasDiproses[];
  let pengingat: PengingatDashboard[];
  try {
    [daftarTugas, pengingat] = await Promise.all([
      ambilTugasDiprosesMahasiswa(mahasiswa.idMahasiswa, waktu.now),
      ambilPengingatDashboard(mahasiswa.idMahasiswa, waktu.now, 5),
    ]);
  } catch (error) {
    console.error(
      "[dashboard] Gagal memuat data:",
      pesanErrorAman(error, "kesalahan database"),
    );
    return (
      <KartuKesalahanData
        pesan={pesanErrorAman(error, "Gagal terhubung ke database.")}
      />
    );
  }

  const ringkasan = hitungRingkasanTugas(daftarTugas);
  const perluTindakLanjut = ambilTugasPerluTindakLanjut(daftarTugas, 5);
  const pengumpulanTerbaru = ambilPengumpulanTerbaru(daftarTugas, 3);
  const persenSelesai =
    ringkasan.total > 0
      ? Math.round((ringkasan.sudah / ringkasan.total) * 100)
      : 0;

  return (
    <div className="space-y-7">
      <header className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-bakrie-primer">
          Ruang mahasiswa · Prototipe
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta sm:text-3xl">
          Dashboard Tugas
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta-lembut sm:text-base">
          Halo,{" "}
          <strong className="font-semibold text-tinta">{mahasiswa.nama}</strong>{" "}
          — mahasiswa {mahasiswa.kelas} ({mahasiswa.bidang}). Data per{" "}
          <strong className="font-semibold text-tinta">
            {formatTanggalJam(waktu.now)}
          </strong>
          {waktu.sumber === "APP_NOW"
            ? " (APP_NOW · simulasi)"
            : " (jam sistem)"}
          .
        </p>
      </header>

      <section aria-label="Ringkasan tugas">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KartuStatistik
            label="Total tugas terbit"
            nilai={ringkasan.total}
            aksen="border-l-bakrie-primer"
            keterangan="Tugas kelas Anda yang sudah terbit hingga waktu aplikasi."
          />
          <KartuStatistik
            label="Belum dikumpulkan"
            nilai={ringkasan.belum}
            aksen={
              ringkasan.lewatTenggat > 0 || ringkasan.kritis > 0
                ? "border-l-bakrie-primer"
                : ringkasan.tenggatDekat > 0
                  ? "border-l-modul-oranye"
                  : "border-l-modul-biru"
            }
            nadaNilai={
              ringkasan.lewatTenggat > 0 || ringkasan.kritis > 0
                ? "text-bakrie-primer"
                : "text-tinta"
            }
            keterangan={
              ringkasan.belum === 0
                ? "Tidak ada tugas yang menunggu."
                : `Kritis ≤24 jam: ${ringkasan.kritis} · Tenggat ≤3 hari: ${ringkasan.tenggatDekat}`
            }
          />
          <KartuStatistik
            label="Lewat tenggat"
            nilai={ringkasan.lewatTenggat}
            aksen="border-l-modul-merah"
            nadaNilai={
              ringkasan.lewatTenggat > 0 ? "text-bakrie-maroon" : "text-tinta"
            }
            keterangan={
              ringkasan.lewatTenggat === 0
                ? "Tidak ada yang lewat tenggat."
                : "Belum dikumpulkan padahal tenggat sudah lewat."
            }
          />
          <KartuStatistik
            label="Sudah dikumpulkan"
            nilai={ringkasan.sudah}
            aksen="border-l-modul-hijau"
            keterangan={`${ringkasan.tepatWaktu} tepat waktu · ${ringkasan.terlambatDikumpulkan} terlambat dikumpulkan.`}
          />
        </div>

        <div className="mt-4 rounded-kartu border border-garis bg-white p-4 shadow-kartu sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <h2 className="text-sm font-bold text-tinta">
              Progres pengumpulan
            </h2>
            <p className="text-xs text-tinta-lembut">
              <span className="font-bold text-tinta">{ringkasan.sudah}</span>{" "}
              dari <span className="font-bold text-tinta">{ringkasan.total}</span>{" "}
              tugas terbit sudah dikumpulkan{" "}
              <span className="font-semibold text-tinta">
                ({persenSelesai}%)
              </span>
            </p>
          </div>
          <div
            role="progressbar"
            aria-label="Persentase tugas terbit yang sudah dikumpulkan"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={persenSelesai}
            aria-valuetext={`${persenSelesai}%`}
            className="mt-3 h-2.5 w-full overflow-hidden rounded-kontrol border border-garis bg-bakrie-panel"
          >
            <div
              className="h-full bg-bakrie-primer"
              style={{ width: `${persenSelesai}%` }}
            />
          </div>
        </div>
      </section>

      <section aria-labelledby="judul-pengingat" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
              Notifikasi dalam aplikasi
            </p>
            <h2
              id="judul-pengingat"
              className="mt-0.5 text-lg font-bold text-tinta"
            >
              Pengingat
            </h2>
          </div>
          <Link
            href="/dashboard/profil"
            className="rounded-kontrol text-sm font-bold text-bakrie-primer underline decoration-bakrie-primer/40 underline-offset-2 hover:text-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
          >
            Kelola tautan Telegram
          </Link>
        </div>

        {pengingat.length === 0 ? (
          <div className="rounded-kartu border border-dashed border-garis bg-white p-5 text-sm leading-relaxed text-tinta-lembut shadow-kartu">
            Belum ada pengingat dalam aplikasi hingga{" "}
            {formatTanggalJam(waktu.now)}. Pengingat H-3 dan H-1 muncul otomatis
            saat tugas yang sudah terbit mendekati tenggat dan belum
            dikumpulkan.
          </div>
        ) : (
          <ul className="grid gap-3">
            {pengingat.map((item) => (
              <li key={item.idNotifikasi}>
                <Link
                  href={`/dashboard/tugas/${encodeURIComponent(item.idPenugasan)}`}
                  className={`block rounded-kartu border border-garis border-l-4 ${
                    item.jenis === "H1"
                      ? "border-l-bakrie-primer"
                      : "border-l-modul-oranye"
                  } bg-white p-4 shadow-kartu transition-colors hover:border-bakrie-primer/50 hover:bg-bakrie-latar focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer`}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <BadgeJenisPengingat jenis={item.jenis} />
                        <span className="inline-flex items-center rounded-kontrol border border-garis bg-bakrie-latar px-2 py-0.5 text-xs font-semibold leading-5 text-tinta-lembut">
                          Dalam aplikasi
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold leading-snug text-tinta sm:text-base">
                        {item.judul}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-tinta-lembut">
                        {item.kodeMk} · {item.namaMk}
                      </p>
                    </div>

                    <div className="shrink-0 text-xs sm:text-right">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                        Tenggat
                      </p>
                      <p className="mt-0.5 font-semibold text-tinta">
                        {formatTanggalJam(item.tenggat)}
                      </p>
                      <p className="mt-0.5 text-tinta-lembut">
                        Pengingat dibuat {formatTanggalJam(item.dibuatPada)}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="judul-perlu-tindak-lanjut" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
              Prioritas
            </p>
            <h2
              id="judul-perlu-tindak-lanjut"
              className="mt-0.5 text-lg font-bold text-tinta"
            >
              Perlu ditindaklanjuti
            </h2>
          </div>
          <Link
            href="/dashboard/tugas"
            className="rounded-kontrol text-sm font-bold text-bakrie-primer underline decoration-bakrie-primer/40 underline-offset-2 hover:text-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
          >
            Lihat semua tugas
          </Link>
        </div>

        {perluTindakLanjut.length === 0 ? (
          <div className="rounded-kartu border border-garis border-l-4 border-l-modul-hijau bg-white p-5 shadow-kartu">
            <p className="text-sm font-bold text-tinta">
              Tidak ada tugas yang menunggu
            </p>
            <p className="mt-1 text-sm leading-relaxed text-tinta-lembut">
              Semua tugas yang sudah terbit untuk kelas Anda telah dikumpulkan
              hingga {formatTanggalJam(waktu.now)}.
            </p>
          </div>
        ) : (
          <ul className="grid gap-3">
            {perluTindakLanjut.map((tugas) => (
              <li key={tugas.idPenugasan}>
                <Link
                  href={`/dashboard/tugas/${encodeURIComponent(tugas.idPenugasan)}`}
                  className={`block rounded-kartu border border-garis border-l-4 ${aksenKiriTugas(tugas)} bg-white p-4 shadow-kartu transition-colors hover:border-bakrie-primer/50 hover:bg-bakrie-latar focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusTugasBadge tugas={tugas} />
                        <span className="inline-flex items-center rounded-kontrol border border-garis bg-bakrie-latar px-2 py-0.5 text-xs font-semibold leading-5 text-tinta-lembut">
                          {tugas.jenis}
                        </span>
                      </div>
                      <p className="mt-2 text-base font-bold leading-snug text-tinta">
                        {tugas.judul}
                      </p>
                      <p className="mt-0.5 text-sm leading-relaxed text-tinta-lembut">
                        <span className="font-semibold text-tinta">
                          {tugas.kodeMk}
                        </span>{" "}
                        · {tugas.namaMk}
                      </p>
                    </div>

                    <div className="shrink-0 sm:text-right">
                      <p className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                        Tenggat
                      </p>
                      <p className="mt-0.5 text-sm font-semibold text-tinta">
                        {formatTanggalJam(tugas.tenggat)}
                      </p>
                      <p
                        className={`mt-0.5 text-xs ${nadaWaktuTugas(tugas)}`}
                      >
                        {keteranganSisaWaktu(tugas, waktu.now)}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="judul-pengumpulan-terbaru" className="space-y-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
            Riwayat ringkas
          </p>
          <h2
            id="judul-pengumpulan-terbaru"
            className="mt-0.5 text-lg font-bold text-tinta"
          >
            Pengumpulan terbaru
          </h2>
        </div>

        {pengumpulanTerbaru.length === 0 ? (
          <div className="rounded-kartu border border-dashed border-garis bg-white p-5 text-sm leading-relaxed text-tinta-lembut shadow-kartu">
            Belum ada pengumpulan Berhasil yang tercatat hingga{" "}
            {formatTanggalJam(waktu.now)}.
          </div>
        ) : (
          <ul className="grid gap-3">
            {pengumpulanTerbaru.map((tugas) => (
              <li key={tugas.idPenugasan}>
                <Link
                  href={`/dashboard/tugas/${encodeURIComponent(tugas.idPenugasan)}`}
                  className="block rounded-kartu border border-garis border-l-4 border-l-modul-hijau bg-white p-4 shadow-kartu transition-colors hover:border-bakrie-primer/50 hover:bg-bakrie-latar focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StatusTugasBadge tugas={tugas} />
                        <span className="inline-flex items-center rounded-kontrol border border-garis bg-bakrie-latar px-2 py-0.5 text-xs font-semibold leading-5 text-tinta-lembut">
                          {tugas.jenis}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-bold leading-snug text-tinta sm:text-base">
                        {tugas.judul}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-tinta-lembut">
                        {tugas.kodeMk} · {tugas.namaMk}
                      </p>
                    </div>

                    <div className="shrink-0 text-xs sm:text-right">
                      {tugas.waktuKumpul ? (
                        <p className="font-semibold text-tinta">
                          {formatTanggalJam(tugas.waktuKumpul)}
                        </p>
                      ) : null}
                      <p className={`mt-0.5 ${nadaWaktuTugas(tugas)}`}>
                        {keteranganPengumpulan(tugas)}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function KartuStatistik({
  label,
  nilai,
  keterangan,
  aksen,
  nadaNilai = "text-tinta",
}: {
  label: string;
  nilai: number;
  keterangan: string;
  aksen: string;
  nadaNilai?: string;
}) {
  return (
    <article
      className={`rounded-kartu border border-garis border-l-4 ${aksen} bg-white p-4 shadow-kartu sm:p-5`}
    >
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
        {label}
      </p>
      <p
        className={`mt-2 text-3xl font-bold leading-none tabular-nums ${nadaNilai}`}
      >
        {nilai}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-tinta-lembut">
        {keterangan}
      </p>
    </article>
  );
}

function KerangkaDashboard() {
  return (
    <div className="space-y-7">
      <p className="sr-only" role="status">
        Memuat dashboard tugas…
      </p>
      <div aria-hidden="true" className="space-y-7">
        <div className="space-y-2.5">
          <div className="h-4 w-40 animate-pulse rounded-kontrol bg-bakrie-panel" />
          <div className="h-8 w-64 max-w-full animate-pulse rounded-kartu bg-bakrie-panel" />
          <div className="h-4 w-full max-w-xl animate-pulse rounded-kontrol bg-bakrie-panel" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((kunci) => (
            <div
              key={kunci}
              className="h-28 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu"
            />
          ))}
        </div>
        <div className="h-24 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu" />
        <div className="space-y-3">
          <div className="h-5 w-48 animate-pulse rounded-kontrol bg-bakrie-panel" />
          <div className="h-20 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu" />
        </div>
        <div className="space-y-3">
          <div className="h-5 w-48 animate-pulse rounded-kontrol bg-bakrie-panel" />
          {[0, 1].map((kunci) => (
            <div
              key={kunci}
              className="h-24 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
