import { Suspense } from "react";

import { KartuKesalahanData } from "@/components/KartuKesalahanData";
import { wajibDosen } from "@/lib/auth";
import {
  ambilKelasDiampu,
  ambilMataKuliahKelasDiampu,
  ambilTugasDosen,
  type KelasDiampu,
  type MkKelasDiampu,
  type TugasDosenRingkas,
} from "@/lib/dosen";
import { pesanErrorAman } from "@/lib/errors";
import {
  formatTanggalJam,
  getNowInfo,
  type InfoWaktu,
} from "@/lib/waktu";

import { FormTerbitkanTugas } from "./form-terbitkan-tugas";
import { TombolPicuPengingat } from "./tombol-picu-pengingat";

export const metadata = {
  title: "Ruang Dosen",
};

const POLA_ID_TUGAS_BARU = /^B\d{4}$/;

export default function DosenPage({
  searchParams,
}: {
  searchParams: Promise<{ terbit?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<KerangkaDosen />}>
      <IsiDosen searchParams={searchParams} />
    </Suspense>
  );
}

async function IsiDosen({
  searchParams,
}: {
  searchParams: Promise<{ terbit?: string | string[] }>;
}) {
  const dosen = await wajibDosen();
  const parameter = await searchParams;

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

  let kelasDiampu: KelasDiampu[];
  let mkDiampu: MkKelasDiampu[];
  let daftarTugas: TugasDosenRingkas[];
  try {
    [kelasDiampu, mkDiampu, daftarTugas] = await Promise.all([
      ambilKelasDiampu(dosen.idDosen),
      ambilMataKuliahKelasDiampu(dosen.idDosen),
      ambilTugasDosen(dosen.idDosen, waktu.now),
    ]);
  } catch (error) {
    console.error(
      "[dosen] Gagal memuat data ruang dosen:",
      pesanErrorAman(error, "kesalahan database"),
    );
    return (
      <KartuKesalahanData
        pesan={pesanErrorAman(error, "Gagal terhubung ke database.")}
      />
    );
  }

  const parameterTerbit = Array.isArray(parameter.terbit)
    ? parameter.terbit[0]
    : parameter.terbit;
  const idTerbit =
    parameterTerbit && POLA_ID_TUGAS_BARU.test(parameterTerbit)
      ? parameterTerbit
      : null;
  const tugasBaru = idTerbit
    ? daftarTugas.find((item) => item.idTugas === idTerbit)
    : undefined;

  const opsiKelas = kelasDiampu.map((kelas) => ({
    idKelas: kelas.idKelas,
    label: `${kelas.bidang} ${kelas.kelas} · ${kelas.idKelas}`,
  }));
  const opsiMk = mkDiampu.map((mk) => ({
    idMk: mk.idMk,
    idKelas: mk.idKelas,
    kodeMk: mk.kodeMk,
    namaMk: mk.namaMk,
  }));

  return (
    <div className="space-y-7">
      <header className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-bakrie-primer">
          Ruang dosen · MVP
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta sm:text-3xl">
          Terbitkan Tugas
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta-lembut sm:text-base">
          Halo,{" "}
          <strong className="font-semibold text-tinta">{dosen.nama}</strong>{" "}
          ({dosen.email}) — data per{" "}
          <strong className="font-semibold text-tinta">
            {formatTanggalJam(waktu.now)}
          </strong>
          {waktu.sumber === "APP_NOW"
            ? " (APP_NOW · simulasi)"
            : " (jam sistem)"}
          .
        </p>
      </header>

      {tugasBaru ? (
        <div
          role="status"
          className="rounded-kartu border border-modul-hijau/70 border-l-4 border-l-modul-hijau bg-modul-hijau/15 px-4 py-3 text-sm leading-relaxed text-tinta shadow-kartu"
        >
          <strong className="font-bold">Tugas berhasil diterbitkan.</strong>{" "}
          <span className="break-words">{tugasBaru.judul}</span> ({tugasBaru.idTugas})
          untuk kelas {tugasBaru.bidang} {tugasBaru.kelas} —{" "}
          {tugasBaru.jumlahMahasiswa} mahasiswa, tenggat{" "}
          {formatTanggalJam(tugasBaru.tenggat)}. Tugas langsung tampil di
          dashboard mahasiswa kelas tersebut.
        </div>
      ) : null}

      <section
        aria-labelledby="judul-picu-pengingat"
        className="rounded-kartu border border-garis border-l-4 border-l-modul-kuning bg-white p-5 shadow-kartu sm:p-6"
      >
        <div className="flex flex-wrap items-center gap-2">
          <h2
            id="judul-picu-pengingat"
            className="text-base font-bold text-tinta"
          >
            Pengingat otomatis H-3/H-1
          </h2>
          <span className="inline-flex items-center rounded-kontrol border border-modul-kuning/80 bg-modul-kuning/20 px-2 py-0.5 text-xs font-bold leading-5 text-tinta">
            Alat demo
          </span>
        </div>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-tinta-lembut">
          Cron Vercel Hobby hanya berjalan sekali sehari (08.00 WIB). Tombol di
          bawah menjalankan satu siklus pengingat yang sama untuk seluruh
          mahasiswa tanpa menunggu cron, termasuk antrean pengiriman Telegram.
          Aman diklik berulang karena siklusnya idempoten.
        </p>
        <div className="mt-4">
          <TombolPicuPengingat />
        </div>
      </section>

      <section
        aria-labelledby="judul-terbitkan-tugas"
        className="rounded-kartu border border-garis border-l-4 border-l-bakrie-primer bg-white p-5 shadow-kartu sm:p-6"
      >
        <h2
          id="judul-terbitkan-tugas"
          className="text-base font-bold text-tinta"
        >
          Terbitkan tugas baru
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-tinta-lembut">
          Pilih kelas yang Anda ampu, mata kuliah, jenis, dan tenggat (WIB).
          Tugas akan dibuat untuk seluruh mahasiswa di kelas tersebut beserta
          penugasan masing-masing.
        </p>
        <div className="mt-5">
          <FormTerbitkanTugas opsiKelas={opsiKelas} opsiMk={opsiMk} />
        </div>
      </section>

      <section
        aria-labelledby="judul-daftar-tugas-dosen"
        className="rounded-kartu border border-garis bg-white p-5 shadow-kartu sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="judul-daftar-tugas-dosen"
            className="text-base font-bold text-tinta"
          >
            Tugas yang Anda terbitkan
          </h2>
          <span className="inline-flex items-center rounded-kontrol border border-garis bg-bakrie-latar px-2 py-0.5 text-xs font-semibold text-tinta-lembut">
            {daftarTugas.length} tugas
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-tinta-lembut">
          Jumlah sudah mengumpulkan dihitung dari pengumpulan berstatus
          Berhasil hingga {formatTanggalJam(waktu.now)}.
        </p>

        {daftarTugas.length === 0 ? (
          <p className="mt-4 rounded-kartu border border-dashed border-garis bg-bakrie-latar p-4 text-sm leading-relaxed text-tinta-lembut">
            Belum ada tugas yang Anda terbitkan. Gunakan formulir di atas untuk
            menerbitkan tugas pertama ke kelas yang Anda ampu.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {daftarTugas.map((tugas) => (
              <li
                key={tugas.idTugas}
                className="rounded-kartu border border-garis border-l-4 border-l-modul-biru bg-bakrie-latar p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-kontrol border border-garis bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-tinta-lembut">
                    {tugas.idTugas}
                  </span>
                  <span className="inline-flex items-center rounded-kontrol border border-modul-biru/70 bg-modul-biru/15 px-2 py-0.5 text-xs font-bold leading-5 text-tinta">
                    {tugas.jenis}
                  </span>
                  <span className="inline-flex items-center rounded-kontrol border border-garis bg-white px-2 py-0.5 text-xs font-semibold text-tinta-lembut">
                    {tugas.bidang} {tugas.kelas}
                  </span>
                </div>
                <p className="mt-2 break-words text-base font-bold leading-snug text-tinta">
                  {tugas.judul}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-tinta-lembut">
                  {tugas.kodeMk} · {tugas.namaMk}
                </p>
                <dl className="mt-3 grid gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
                  <div className="flex flex-wrap gap-x-1.5">
                    <dt className="font-semibold text-tinta-lembut">Tenggat:</dt>
                    <dd className="font-bold text-tinta">
                      {formatTanggalJam(tugas.tenggat)}
                    </dd>
                  </div>
                  <div className="flex flex-wrap gap-x-1.5">
                    <dt className="font-semibold text-tinta-lembut">
                      Estimasi pengerjaan:
                    </dt>
                    <dd className="font-bold text-tinta">
                      {tugas.estimasiJam} jam
                    </dd>
                  </div>
                  <div className="flex flex-wrap gap-x-1.5">
                    <dt className="font-semibold text-tinta-lembut">
                      Mahasiswa:
                    </dt>
                    <dd className="font-bold text-tinta">
                      {tugas.jumlahMahasiswa} orang
                    </dd>
                  </div>
                  <div className="flex flex-wrap gap-x-1.5">
                    <dt className="font-semibold text-tinta-lembut">
                      Sudah mengumpulkan:
                    </dt>
                    <dd
                      className={`font-bold ${
                        tugas.jumlahTerkumpul >= tugas.jumlahMahasiswa &&
                        tugas.jumlahMahasiswa > 0
                          ? "text-bakrie-primer"
                          : "text-tinta"
                      }`}
                    >
                      {tugas.jumlahTerkumpul} dari {tugas.jumlahMahasiswa}
                    </dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function KerangkaDosen() {
  return (
    <div className="space-y-7">
      <p className="sr-only" role="status">
        Memuat ruang dosen…
      </p>
      <div aria-hidden="true" className="space-y-7">
        <div className="space-y-2.5">
          <div className="h-4 w-40 animate-pulse rounded-kontrol bg-bakrie-panel" />
          <div className="h-8 w-64 max-w-full animate-pulse rounded-kartu bg-bakrie-panel" />
          <div className="h-4 w-full max-w-xl animate-pulse rounded-kontrol bg-bakrie-panel" />
        </div>
        <div className="h-72 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu" />
        <div className="space-y-3">
          <div className="h-5 w-48 animate-pulse rounded-kontrol bg-bakrie-panel" />
          <div className="h-24 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu" />
        </div>
      </div>
    </div>
  );
}
