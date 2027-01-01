"use client";

import { useActionState } from "react";

import { picuPengingatManual } from "./actions";
import { STATUS_PICU_PENGINGAT_AWAL } from "./status";

const KARTU_ANGKA = [
  { kunci: "h3Baru", label: "Notifikasi H-3 baru" },
  { kunci: "h1Baru", label: "Notifikasi H-1 baru" },
  { kunci: "telegramTerkirim", label: "Telegram terkirim" },
  { kunci: "telegramDilewati", label: "Telegram dilewati" },
] as const;

/**
 * Tombol demo "Jalankan Pengingat Sekarang" di ruang dosen.
 *
 * Memanggil Server Action `picuPengingatManual` (yang memeriksa ulang sesi
 * dosen lewat `wajibDosen()` di server) lalu menampilkan ringkasan siklus
 * pengingat H-3/H-1 beserta hasil kanal Telegram.
 */
export function TombolPicuPengingat() {
  const [status, formAction, sedangProses] = useActionState(
    picuPengingatManual,
    STATUS_PICU_PENGINGAT_AWAL,
  );
  const ringkasan = status.ringkasan;

  return (
    <div className="space-y-4">
      <form action={formAction} aria-busy={sedangProses}>
        <button
          type="submit"
          disabled={sedangProses}
          className="inline-flex items-center justify-center rounded-kontrol bg-bakrie-primer px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sedangProses
            ? "Menjalankan siklus pengingat…"
            : "Jalankan Pengingat Sekarang"}
        </button>
      </form>

      {status.pesanError ? (
        <div
          role="alert"
          className="rounded-kartu border border-bakrie-primer/40 border-l-4 border-l-bakrie-primer bg-white px-4 py-3 text-sm font-semibold leading-relaxed text-bakrie-maroon shadow-kartu"
        >
          {status.pesanError}
        </div>
      ) : null}

      {ringkasan ? (
        <div
          role="status"
          className="rounded-kartu border border-modul-hijau/70 border-l-4 border-l-modul-hijau bg-modul-hijau/15 px-4 py-4 shadow-kartu"
        >
          <p className="text-sm font-bold text-tinta">
            Siklus pengingat selesai dijalankan.
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-tinta-lembut">
            Waktu acuan: {ringkasan.waktuTeks} · Total notifikasi baru:{" "}
            <strong className="font-bold text-tinta">
              {ringkasan.totalNotifikasiBaru}
            </strong>
            .
          </p>

          <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {KARTU_ANGKA.map((kartu) => (
              <div
                key={kartu.kunci}
                className="rounded-kartu border border-garis bg-white p-3"
              >
                <dt className="text-xs font-semibold leading-snug text-tinta-lembut">
                  {kartu.label}
                </dt>
                <dd className="mt-1 text-2xl font-bold leading-none tabular-nums text-tinta">
                  {ringkasan[kartu.kunci]}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-3 text-xs leading-relaxed text-tinta-lembut">
            Antrean Telegram diproses:{" "}
            <strong className="font-bold text-tinta">
              {ringkasan.telegramDiproses}
            </strong>{" "}
            (diantrikan siklus ini: {ringkasan.telegramDiantrikan}; gagal:{" "}
            {ringkasan.telegramGagal}).
          </p>

          {ringkasan.totalNotifikasiBaru === 0 ? (
            <p className="mt-2 text-xs leading-relaxed text-tinta-lembut">
              Tidak ada pengingat baru pada siklus ini — semua tugas di jendela
              H-3/H-1 sudah dibuatkan pengingat sebelumnya (idempoten).
            </p>
          ) : null}
          {ringkasan.telegramDiantrikan === 0 &&
          ringkasan.totalNotifikasiBaru > 0 ? (
            <p className="mt-2 text-xs leading-relaxed text-tinta-lembut">
              Tidak ada pesan Telegram yang diantrikan — belum ada mahasiswa
              penerima yang menautkan akun Telegram.
            </p>
          ) : null}
          {ringkasan.telegramDilewati > 0 ? (
            <p className="mt-2 text-xs leading-relaxed text-tinta-lembut">
              {ringkasan.telegramDilewati} pesan Telegram dilewati (mis.
              TELEGRAM_BOT_TOKEN di server belum diisi atau tautan Telegram
              sudah diputus).
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
