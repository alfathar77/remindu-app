import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { BadgeJenisPengingat } from "@/components/BadgeJenisPengingat";
import { KartuKesalahanData } from "@/components/KartuKesalahanData";
import {
  aksenKiriTugas,
  nadaWaktuTugas,
  StatusTugasBadge,
} from "@/components/StatusTugasBadge";
import { wajibMahasiswa } from "@/lib/auth";
import { formatUkuranBerkas } from "@/lib/berkas-pengumpulan";
import { pesanErrorAman } from "@/lib/errors";
import {
  ambilPengingatTugas,
  type KanalPengingat,
  type PengingatTugas,
  type StatusKanalUI,
} from "@/lib/notifikasi/baca";
import {
  ambilBerkasPengumpulan,
  type BerkasPengumpulanPublik,
} from "@/lib/pengumpulan";
import {
  keteranganPengumpulan,
  keteranganSisaWaktu,
  LABEL_STATUS_TUGAS,
  type TugasDiproses,
} from "@/lib/status-tugas";
import { ambilTugasDiprosesMahasiswa } from "@/lib/tugas";
import {
  formatTanggalJam,
  getNowInfo,
  type InfoWaktu,
} from "@/lib/waktu";

import { FormKumpulkanTugas } from "./form-kumpulkan";

export const metadata = {
  title: "Detail Tugas",
};

const POLA_ID_PENUGASAN = /^[A-Za-z0-9_-]{1,32}$/;

export default function DetailTugasPage({
  params,
  searchParams,
}: {
  params: Promise<{ idPenugasan: string }>;
  searchParams: Promise<{ unggah?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<KerangkaDetailTugas />}>
      <IsiDetailTugas params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function IsiDetailTugas({
  params,
  searchParams,
}: {
  params: Promise<{ idPenugasan: string }>;
  searchParams: Promise<{ unggah?: string | string[] }>;
}) {
  const mahasiswa = await wajibMahasiswa();
  const [{ idPenugasan }, parameter] = await Promise.all([
    params,
    searchParams,
  ]);

  if (!POLA_ID_PENUGASAN.test(idPenugasan)) notFound();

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
  let riwayatPengingat: PengingatTugas[];
  let berkasPengumpulan: Map<string, BerkasPengumpulanPublik> | null = null;
  try {
    // Query selalu dibatasi pada penugasan milik mahasiswa yang login dan
    // tugas yang sudah terbit as-of `waktu.now`.
    [daftarTugas, riwayatPengingat] = await Promise.all([
      ambilTugasDiprosesMahasiswa(mahasiswa.idMahasiswa, waktu.now),
      ambilPengingatTugas(mahasiswa.idMahasiswa, idPenugasan, waktu.now),
    ]);
    const calon = daftarTugas.find((item) => item.idPenugasan === idPenugasan);
    if (calon && calon.riwayat.length > 0) {
      // Hanya metadata berkas (tanpa isi) untuk riwayat yang ditampilkan.
      berkasPengumpulan = await ambilBerkasPengumpulan(
        calon.riwayat.map((baris) => baris.idUnggah),
      );
    }
  } catch (error) {
    console.error(
      "[detail-tugas] Gagal memuat tugas:",
      pesanErrorAman(error, "kesalahan database"),
    );
    return (
      <KartuKesalahanData
        pesan={pesanErrorAman(error, "Gagal terhubung ke database.")}
      />
    );
  }

  const tugas = daftarTugas.find((item) => item.idPenugasan === idPenugasan);
  if (!tugas) notFound();

  const petaBerkas = berkasPengumpulan ?? new Map<string, BerkasPengumpulanPublik>();
  const barisBerhasilPertama =
    tugas.riwayat.find((baris) => baris.hasil === "Berhasil") ?? null;
  const berkasKumpul = barisBerhasilPertama
    ? (petaBerkas.get(barisBerhasilPertama.idUnggah) ?? null)
    : null;
  const parameterUnggah = Array.isArray(parameter.unggah)
    ? parameter.unggah[0]
    : parameter.unggah;
  const baruDiunggah =
    parameterUnggah === "berhasil" && tugas.waktuKumpul !== null;
  const sisaWaktu = keteranganSisaWaktu(tugas, waktu.now);
  const keteranganKumpul = keteranganPengumpulan(tugas);

  return (
    <div className="space-y-6">
      <nav aria-label="Remah roti" className="text-xs font-semibold">
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-tinta-lembut">
          <li>
            <Link
              href="/dashboard"
              className="rounded-kontrol underline-offset-2 hover:text-bakrie-primer hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
            >
              Beranda
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/dashboard/tugas"
              className="rounded-kontrol underline-offset-2 hover:text-bakrie-primer hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
            >
              Daftar Tugas
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="text-tinta">
            Detail tugas
          </li>
        </ol>
      </nav>

      <header className="max-w-3xl">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusTugasBadge tugas={tugas} />
          <span className="inline-flex items-center rounded-kontrol border border-garis bg-white px-2 py-0.5 text-xs font-semibold leading-5 text-tinta-lembut">
            {tugas.jenis}
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-tinta sm:text-3xl">
          {tugas.judul}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta-lembut sm:text-base">
          <strong className="font-semibold text-tinta">
            {tugas.kodeMk}
          </strong>{" "}
          · {tugas.namaMk} · {tugas.sks} SKS
        </p>
        <p className="mt-1 text-xs leading-relaxed text-tinta-lembut">
          Data per{" "}
          <strong className="font-semibold text-tinta">
            {formatTanggalJam(waktu.now)}
          </strong>
          {waktu.sumber === "APP_NOW"
            ? " (APP_NOW · simulasi)"
            : " (jam sistem)"}
          .
        </p>
      </header>

      {baruDiunggah && tugas.waktuKumpul ? (
        <div
          role="status"
          className="rounded-kartu border border-modul-hijau/70 border-l-4 border-l-modul-hijau bg-modul-hijau/15 px-4 py-3 text-sm leading-relaxed text-tinta shadow-kartu"
        >
          <strong className="font-bold">
            Pengumpulan berhasil disimpan.
          </strong>{" "}
          Tugas tercatat dikumpulkan pada {formatTanggalJam(tugas.waktuKumpul)}{" "}
          dengan status{" "}
          <strong className="font-bold">
            {LABEL_STATUS_TUGAS[tugas.status]}
          </strong>
          .
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section
          aria-labelledby="judul-status-pengumpulan"
          className={`rounded-kartu border border-garis border-l-4 ${aksenKiriTugas(tugas)} bg-white p-5 shadow-kartu`}
        >
          <h2
            id="judul-status-pengumpulan"
            className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut"
          >
            Status pengumpulan
          </h2>

          {tugas.waktuKumpul ? (
            <>
              <p className="mt-3 text-2xl font-bold leading-tight text-tinta">
                {formatTanggalJam(tugas.waktuKumpul)}
              </p>
              <p
                className={`mt-1 text-sm ${nadaWaktuTugas(tugas)}`}
              >
                {keteranganKumpul}
              </p>
              {berkasKumpul ? (
                <p className="mt-2 break-words text-xs leading-relaxed text-tinta">
                  Berkas:{" "}
                  <strong className="font-semibold">
                    {berkasKumpul.namaBerkas}
                  </strong>{" "}
                  ({formatUkuranBerkas(berkasKumpul.ukuranByte)})
                </p>
              ) : null}
              <p className="mt-3 text-xs leading-relaxed text-tinta-lembut">
                Waktu kumpul diambil dari unggahan berstatus Berhasil yang
                paling awal hingga {formatTanggalJam(waktu.now)}. Tenggat:{" "}
                {formatTanggalJam(tugas.tenggat)}.
              </p>
            </>
          ) : (
            <>
              <p
                className={`mt-3 text-2xl font-bold leading-tight ${kelasNilaiWaktu(tugas)}`}
              >
                {sisaWaktu}
              </p>
              <p className="mt-1 text-sm font-semibold text-tinta">
                {catatanStatusBelum(tugas)}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-tinta-lembut">
                Tugas belum memiliki unggahan berstatus Berhasil hingga{" "}
                {formatTanggalJam(waktu.now)}. Tenggat:{" "}
                {formatTanggalJam(tugas.tenggat)}.
              </p>
            </>
          )}
        </section>

        <section
          aria-labelledby="judul-rincian-tugas"
          className="rounded-kartu border border-garis bg-white p-5 shadow-kartu"
        >
          <h2
            id="judul-rincian-tugas"
            className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut"
          >
            Rincian tugas
          </h2>
          <dl className="mt-3 grid gap-x-6 gap-y-3.5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                Mata kuliah
              </dt>
              <dd className="mt-0.5 font-semibold text-tinta">
                {tugas.kodeMk} · {tugas.namaMk}
              </dd>
              <dd className="text-xs text-tinta-lembut">{tugas.sks} SKS</dd>
            </div>

            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                Jenis tugas
              </dt>
              <dd className="mt-0.5 font-semibold text-tinta">
                {tugas.jenis}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                Tenggat
              </dt>
              <dd className="mt-0.5 font-semibold text-tinta">
                {formatTanggalJam(tugas.tenggat)}
              </dd>
              {sisaWaktu ? (
                <dd className={`text-xs ${nadaWaktuTugas(tugas)}`}>
                  {sisaWaktu}
                </dd>
              ) : null}
            </div>

            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                Waktu terbit
              </dt>
              <dd className="mt-0.5 font-semibold text-tinta">
                {formatTanggalJam(tugas.waktuTerbit)}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                Estimasi pengerjaan
              </dt>
              <dd className="mt-0.5 font-semibold text-tinta">
                {tugas.estimasiJam} jam
              </dd>
            </div>

            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                ID tugas
              </dt>
              <dd className="mt-1">
                <code className="rounded-kontrol bg-bakrie-panel px-1.5 py-0.5 font-mono text-xs font-semibold text-tinta">
                  {tugas.idTugas}
                </code>
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {tugas.waktuKumpul === null ? (
        <section
          aria-labelledby="judul-kumpulkan-tugas"
          className={`rounded-kartu border border-garis border-l-4 ${aksenKiriTugas(tugas)} bg-white p-5 shadow-kartu`}
        >
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
            Pengumpulan
          </p>
          <h2
            id="judul-kumpulkan-tugas"
            className="mt-0.5 text-base font-bold text-tinta"
          >
            Kumpulkan tugas
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-tinta-lembut">
            {tugas.status === "lewat_tenggat"
              ? "Tenggat sudah lewat, tetapi pengumpulan masih dibuka dan akan tercatat sebagai Terlambat dikumpulkan."
              : "Unggah berkas tugas sebelum tenggat. Setelah berhasil dikumpulkan, unggah ulang tidak tersedia."}
          </p>
          <FormKumpulkanTugas
            idPenugasan={tugas.idPenugasan}
            terlambat={tugas.tenggat.getTime() <= waktu.now.getTime()}
          />
        </section>
      ) : null}

      <section
        aria-labelledby="judul-riwayat-pengumpulan"
        className="rounded-kartu border border-garis bg-white p-5 shadow-kartu"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="judul-riwayat-pengumpulan"
            className="text-base font-bold text-tinta"
          >
            Riwayat percobaan pengumpulan
          </h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-tinta-lembut">
          Hanya percobaan dengan waktu unggah sampai{" "}
          {formatTanggalJam(waktu.now)} yang ditampilkan, diurutkan dari yang
          paling awal. Status pengumpulan ditentukan oleh unggahan Berhasil
          pertama.
        </p>

        {tugas.riwayat.length === 0 ? (
          <p className="mt-4 rounded-kartu border border-dashed border-garis bg-bakrie-latar p-4 text-sm leading-relaxed text-tinta-lembut">
            Belum ada percobaan pengumpulan yang tercatat hingga waktu
            aplikasi.
          </p>
        ) : (
          <ol className="mt-4 space-y-2.5">
            {tugas.riwayat.map((baris, indeks) => {
              const berkasRiwayat = petaBerkas.get(baris.idUnggah) ?? null;
              return (
                <li
                  key={baris.idUnggah}
                  className="flex flex-col gap-2 rounded-kartu border border-garis bg-bakrie-latar p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                      Percobaan {indeks + 1}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-kontrol border px-2 py-0.5 text-xs font-bold leading-5 ${
                        baris.hasil === "Berhasil"
                          ? "border-modul-hijau/80 bg-modul-hijau/20 text-tinta"
                          : "border-modul-merah bg-modul-merah text-white"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                          baris.hasil === "Berhasil"
                            ? "bg-modul-hijau"
                            : "bg-white"
                        }`}
                      />
                      {baris.hasil}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-semibold text-tinta">
                      {formatTanggalJam(baris.waktuUnggah)}
                    </span>
                    {berkasRiwayat ? (
                      <span className="inline-flex flex-wrap items-center gap-1 rounded-kontrol border border-garis bg-white px-1.5 py-0.5 text-[11px] font-semibold text-tinta">
                        Berkas:
                        <span className="break-all font-normal">
                          {berkasRiwayat.namaBerkas}
                        </span>
                        ({formatUkuranBerkas(berkasRiwayat.ukuranByte)})
                      </span>
                    ) : (
                      <span className="rounded-kontrol border border-garis bg-white px-1.5 py-0.5 text-[11px] font-semibold text-tinta-lembut">
                        Data simulasi
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section
        aria-labelledby="judul-pengingat-telegram"
        className="rounded-kartu border border-garis bg-white p-5 shadow-kartu"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
              Notifikasi
            </p>
            <h2
              id="judul-pengingat-telegram"
              className="mt-0.5 text-base font-bold text-tinta"
            >
              Pengingat &amp; integrasi Telegram
            </h2>
          </div>
          <Link
            href="/dashboard/profil"
            className="rounded-kontrol text-sm font-bold text-bakrie-primer underline decoration-bakrie-primer/40 underline-offset-2 hover:text-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
          >
            Kelola tautan Telegram
          </Link>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-tinta-lembut">
          Pengingat otomatis H-3 (sisa 24–72 jam) dan H-1 (sisa ≤24 jam) dibuat
          setelah tugas terbit dan sebelum tenggat, bila belum ada pengumpulan
          Berhasil hingga {formatTanggalJam(waktu.now)}. Hanya pengingat sampai
          waktu aplikasi yang ditampilkan.
        </p>

        {riwayatPengingat.length === 0 ? (
          <p className="mt-4 rounded-kartu border border-dashed border-garis bg-bakrie-latar p-4 text-sm leading-relaxed text-tinta-lembut">
            Belum ada pengingat untuk tugas ini hingga{" "}
            {formatTanggalJam(waktu.now)}. Pengingat muncul otomatis saat sisa
            waktu masuk jendela H-3 atau H-1 dan tugas belum dikumpulkan.
          </p>
        ) : (
          <ol className="mt-4 space-y-3">
            {riwayatPengingat.map((item) => {
              const kanalAplikasi =
                item.kanal.find((kanal) => kanal.kanal === "dalam_aplikasi") ??
                null;
              const kanalTelegram =
                item.kanal.find((kanal) => kanal.kanal === "telegram") ?? null;

              return (
                <li
                  key={item.idNotifikasi}
                  className="rounded-kartu border border-garis bg-bakrie-latar p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <BadgeJenisPengingat jenis={item.jenis} />
                    <span className="text-xs font-semibold text-tinta-lembut">
                      Dibuat {formatTanggalJam(item.dibuatPada)}
                    </span>
                  </div>
                  <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-kartu border border-garis bg-white p-3">
                      <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                        Dalam aplikasi
                      </dt>
                      <dd className="mt-1.5 text-sm">
                        <StatusKanalPengingat
                          kanal={kanalAplikasi}
                          nama="dalam_aplikasi"
                          now={waktu.now}
                        />
                      </dd>
                    </div>
                    <div className="rounded-kartu border border-garis bg-white p-3">
                      <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                        Telegram
                      </dt>
                      <dd className="mt-1.5 text-sm">
                        <StatusKanalPengingat
                          kanal={kanalTelegram}
                          nama="telegram"
                          now={waktu.now}
                        />
                      </dd>
                    </div>
                  </dl>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <div>
        <Link
          href="/dashboard/tugas"
          className="inline-flex items-center justify-center rounded-kontrol border border-bakrie-primer/40 bg-white px-4 py-2 text-sm font-bold text-bakrie-primer transition-colors hover:bg-bakrie-primer hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
        >
          ← Kembali ke daftar tugas
        </Link>
      </div>
    </div>
  );
}

function kelasNilaiWaktu(tugas: TugasDiproses): string {
  if (
    tugas.status === "lewat_tenggat" ||
    (tugas.status === "belum_dikumpulkan" && tugas.urgensi === "kritis")
  ) {
    return "text-bakrie-primer";
  }
  if (
    tugas.status === "belum_dikumpulkan" &&
    tugas.urgensi === "mendesak"
  ) {
    return "text-bakrie-maroon";
  }
  return "text-tinta";
}

function catatanStatusBelum(tugas: TugasDiproses): string {
  if (tugas.status === "lewat_tenggat") {
    return "Tenggat sudah lewat dan belum ada unggahan Berhasil.";
  }
  if (tugas.urgensi === "kritis") {
    return "Tenggat tinggal 24 jam atau kurang — segera kumpulkan.";
  }
  if (tugas.urgensi === "mendesak") {
    return "Tenggat dalam 3 hari — siapkan pengumpulan.";
  }
  return "Belum dikumpulkan hingga waktu aplikasi.";
}

const KELAS_STATUS_KANAL: Record<StatusKanalUI, string> = {
  menunggu: "border-modul-biru/80 bg-modul-biru/15 text-tinta",
  mengirim: "border-modul-kuning bg-modul-kuning/30 text-tinta",
  terkirim: "border-modul-hijau/80 bg-modul-hijau/20 text-tinta",
  gagal: "border-modul-merah bg-modul-merah text-white",
  dilewati: "border-garis bg-bakrie-panel text-tinta-lembut",
};

const KELAS_TITIK_KANAL: Record<StatusKanalUI, string> = {
  menunggu: "bg-modul-biru",
  mengirim: "bg-modul-kuning",
  terkirim: "bg-modul-hijau",
  gagal: "bg-white",
  dilewati: "bg-tinta-lembut",
};

const LABEL_STATUS_KANAL: Record<StatusKanalUI, string> = {
  menunggu: "Menunggu dikirim",
  mengirim: "Sedang dikirim",
  terkirim: "Terkirim",
  gagal: "Gagal",
  dilewati: "Dilewati",
};

function StatusKanalPengingat({
  kanal,
  nama,
  now,
}: {
  kanal: KanalPengingat | null;
  nama: "dalam_aplikasi" | "telegram";
  now: Date;
}) {
  if (!kanal) {
    return (
      <>
        <span className="inline-flex items-center gap-1.5 rounded-kontrol border border-dashed border-garis bg-bakrie-latar px-2 py-0.5 text-xs font-bold leading-5 text-tinta-lembut">
          Tidak diantrikan
        </span>
        <p className="mt-1.5 text-xs leading-relaxed text-tinta-lembut">
          {nama === "telegram"
            ? "Akun belum menautkan Telegram saat pengingat ini dibuat."
            : "Kanal dalam aplikasi belum tercatat."}
        </p>
      </>
    );
  }

  const waktuTeks =
    kanal.waktuKirim && kanal.waktuKirim.getTime() <= now.getTime()
      ? formatTanggalJam(kanal.waktuKirim)
      : null;
  const labelWaktu =
    kanal.status === "gagal" ? "Percobaan terakhir" : "Waktu proses";

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-kontrol border px-2 py-0.5 text-xs font-bold leading-5 ${KELAS_STATUS_KANAL[kanal.status]}`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${KELAS_TITIK_KANAL[kanal.status]}`}
          />
          {LABEL_STATUS_KANAL[kanal.status]}
        </span>
        {kanal.status === "gagal" ? (
          <span className="text-xs font-semibold text-tinta-lembut">
            Percobaan {kanal.percobaan}/3
            {kanal.bisaDiulang && kanal.percobaan < 3
              ? " · akan diulang"
              : ""}
          </span>
        ) : null}
      </div>
      {waktuTeks ? (
        <p className="mt-1.5 text-xs leading-relaxed text-tinta-lembut">
          {labelWaktu} {waktuTeks}.
        </p>
      ) : null}
      {kanal.galat && (kanal.status === "gagal" || kanal.status === "dilewati") ? (
        <p className="mt-1 break-words text-xs leading-relaxed text-tinta-lembut">
          {kanal.galat}
        </p>
      ) : null}
    </>
  );
}

function KerangkaDetailTugas() {
  return (
    <div className="space-y-6">
      <p className="sr-only" role="status">
        Memuat detail tugas…
      </p>
      <div aria-hidden="true" className="space-y-6">
        <div className="h-4 w-56 max-w-full animate-pulse rounded-kontrol bg-bakrie-panel" />
        <div className="space-y-2.5">
          <div className="h-6 w-44 animate-pulse rounded-kontrol bg-bakrie-panel" />
          <div className="h-8 w-80 max-w-full animate-pulse rounded-kartu bg-bakrie-panel" />
          <div className="h-4 w-64 max-w-full animate-pulse rounded-kontrol bg-bakrie-panel" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-44 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu" />
          <div className="h-44 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu" />
        </div>
        <div className="h-40 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu" />
      </div>
    </div>
  );
}
