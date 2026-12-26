"use client";

import { useActionState, useState } from "react";

import {
  BATAS_JUDUL_MAKS,
  ESTIMASI_JAM_MAKS,
  ESTIMASI_JAM_MIN,
  JENIS_TUGAS_BARU,
} from "@/lib/validasi-tugas-baru";

import { terbitkanTugas } from "./actions";
import { STATUS_TERBITKAN_AWAL } from "./status";

const KELAS_INPUT =
  "mt-1.5 block w-full rounded-kontrol border border-garis bg-white px-3 py-2.5 text-base text-tinta placeholder:text-tinta-lembut/70 focus:border-bakrie-primer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:bg-bakrie-panel";

export type OpsiKelas = { idKelas: string; label: string };
export type OpsiMk = {
  idMk: string;
  idKelas: string;
  kodeMk: string;
  namaMk: string;
};

/**
 * Form terbitkan tugas baru. Nilai dikendalikan state klien supaya isian tidak
 * hilang ketika server mengembalikan pesan galat validasi.
 */
export function FormTerbitkanTugas({
  opsiKelas,
  opsiMk,
}: {
  opsiKelas: OpsiKelas[];
  opsiMk: OpsiMk[];
}) {
  const [status, formAction, sedangProses] = useActionState(
    terbitkanTugas,
    STATUS_TERBITKAN_AWAL,
  );

  const [idKelas, setIdKelas] = useState(opsiKelas[0]?.idKelas ?? "");
  const [idMk, setIdMk] = useState(
    opsiMk.find((mk) => mk.idKelas === opsiKelas[0]?.idKelas)?.idMk ?? "",
  );
  const [jenis, setJenis] = useState<string>("Latihan");
  const [judul, setJudul] = useState("");
  const [tenggatLokal, setTenggatLokal] = useState("");
  const [estimasiJam, setEstimasiJam] = useState("2");

  const mkTersedia = opsiMk.filter((mk) => mk.idKelas === idKelas);
  const adaError = Boolean(status.pesanError);

  if (opsiKelas.length === 0) {
    return (
      <p className="rounded-kartu border border-dashed border-garis bg-bakrie-latar p-4 text-sm leading-relaxed text-tinta-lembut">
        Akun dosen ini belum memiliki kelas yang diampu. Hubungi pengelola
        data simulasi untuk menambahkan pemetaan kelas.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-5" aria-label="Form terbitkan tugas">
      {status.pesanError ? (
        <div
          id="terbit-error"
          role="alert"
          className="rounded-kartu border border-bakrie-primer/40 border-l-4 border-l-bakrie-primer bg-white px-4 py-3 text-sm font-semibold leading-relaxed text-bakrie-maroon shadow-kartu"
        >
          {status.pesanError}
        </div>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="idKelas" className="block text-sm font-bold text-tinta">
            Kelas tujuan
          </label>
          <select
            id="idKelas"
            name="idKelas"
            required
            value={idKelas}
            onChange={(event) => {
              const nilai = event.target.value;
              setIdKelas(nilai);
              const tersedia = opsiMk.filter((mk) => mk.idKelas === nilai);
              setIdMk(tersedia[0]?.idMk ?? "");
            }}
            disabled={sedangProses}
            aria-invalid={adaError || undefined}
            aria-describedby={adaError ? "terbit-error" : undefined}
            className={KELAS_INPUT}
          >
            {opsiKelas.map((kelas) => (
              <option key={kelas.idKelas} value={kelas.idKelas}>
                {kelas.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="idMk" className="block text-sm font-bold text-tinta">
            Mata kuliah
          </label>
          <select
            id="idMk"
            name="idMk"
            required
            value={idMk}
            onChange={(event) => setIdMk(event.target.value)}
            disabled={sedangProses || mkTersedia.length === 0}
            aria-invalid={adaError || undefined}
            aria-describedby={adaError ? "terbit-error" : undefined}
            className={KELAS_INPUT}
          >
            {mkTersedia.length === 0 ? (
              <option value="">Tidak ada mata kuliah</option>
            ) : (
              mkTersedia.map((mk) => (
                <option key={mk.idMk} value={mk.idMk}>
                  {mk.kodeMk} · {mk.namaMk}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label htmlFor="jenis" className="block text-sm font-bold text-tinta">
            Jenis tugas
          </label>
          <select
            id="jenis"
            name="jenis"
            required
            value={jenis}
            onChange={(event) => setJenis(event.target.value)}
            disabled={sedangProses}
            aria-invalid={adaError || undefined}
            aria-describedby={adaError ? "terbit-error" : undefined}
            className={KELAS_INPUT}
          >
            {JENIS_TUGAS_BARU.map((nilai) => (
              <option key={nilai} value={nilai}>
                {nilai}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="estimasiJam"
            className="block text-sm font-bold text-tinta"
          >
            Estimasi pengerjaan
          </label>
          <div className="mt-1.5 flex items-center gap-2">
            <input
              id="estimasiJam"
              name="estimasiJam"
              type="number"
              required
              min={ESTIMASI_JAM_MIN}
              max={ESTIMASI_JAM_MAKS}
              step={1}
              inputMode="numeric"
              value={estimasiJam}
              onChange={(event) => setEstimasiJam(event.target.value)}
              disabled={sedangProses}
              aria-invalid={adaError || undefined}
              aria-describedby={adaError ? "terbit-error" : "bantuan-estimasi"}
              className="block w-24 rounded-kontrol border border-garis bg-white px-3 py-2.5 text-base text-tinta focus:border-bakrie-primer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:bg-bakrie-panel"
            />
            <span className="text-sm font-semibold text-tinta-lembut">jam</span>
          </div>
          <p
            id="bantuan-estimasi"
            className="mt-1 text-xs leading-relaxed text-tinta-lembut"
          >
            Bilangan bulat {ESTIMASI_JAM_MIN}–{ESTIMASI_JAM_MAKS} jam.
          </p>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="judul" className="block text-sm font-bold text-tinta">
            Judul tugas
          </label>
          <input
            id="judul"
            name="judul"
            type="text"
            required
            minLength={3}
            maxLength={BATAS_JUDUL_MAKS}
            value={judul}
            onChange={(event) => setJudul(event.target.value)}
            disabled={sedangProses}
            placeholder="Contoh: Laporan Analisis Data Penjualan"
            aria-invalid={adaError || undefined}
            aria-describedby={adaError ? "terbit-error" : "bantuan-judul"}
            className={KELAS_INPUT}
          />
          <p
            id="bantuan-judul"
            className="mt-1 text-xs leading-relaxed text-tinta-lembut"
          >
            3–{BATAS_JUDUL_MAKS} karakter, unik di dalam kelas tujuan.
          </p>
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="tenggatLokal"
            className="block text-sm font-bold text-tinta"
          >
            Tenggat (WIB)
          </label>
          <input
            id="tenggatLokal"
            name="tenggatLokal"
            type="datetime-local"
            required
            value={tenggatLokal}
            onChange={(event) => setTenggatLokal(event.target.value)}
            disabled={sedangProses}
            aria-invalid={adaError || undefined}
            aria-describedby={adaError ? "terbit-error" : "bantuan-tenggat"}
            className={`${KELAS_INPUT} sm:max-w-sm`}
          />
          <p
            id="bantuan-tenggat"
            className="mt-1 text-xs leading-relaxed text-tinta-lembut"
          >
            Waktu Asia/Jakarta (WIB). Tenggat harus setelah waktu sekarang.
          </p>
        </div>
      </div>

      <button
        type="submit"
        disabled={sedangProses}
        className="inline-flex items-center justify-center rounded-kontrol bg-bakrie-primer px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:opacity-60"
      >
        {sedangProses ? "Menerbitkan…" : "Terbitkan tugas"}
      </button>
    </form>
  );
}
