"use client";

import { useActionState } from "react";

import {
  STATUS_BUAT_KODE_AWAL,
  STATUS_PUTUS_TAUTAN_AWAL,
} from "./status";
import { buatKodeTautan, putuskanTautan } from "./actions";

/**
 * Panel status tautan Telegram + aksi buat kode / putuskan tautan.
 * Tidak pernah menerima atau menampilkan chat_id; hanya status, username
 * Telegram opsional, dan waktu tautan.
 */
export function FormTelegram({
  tertaut,
  namaPengguna,
  tertautPadaTeks,
  usernameBot,
}: {
  tertaut: boolean;
  namaPengguna: string | null;
  tertautPadaTeks: string | null;
  usernameBot: string | null;
}) {
  const [statusKode, aksiBuatKode, sedangBuatKode] = useActionState(
    buatKodeTautan,
    STATUS_BUAT_KODE_AWAL,
  );
  const [statusPutus, aksiPutusTautan, sedangPutus] = useActionState(
    putuskanTautan,
    STATUS_PUTUS_TAUTAN_AWAL,
  );
  const botAktif = statusKode.usernameBot ?? usernameBot;

  return (
    <div className="space-y-5">
      <div
        className={`rounded-kartu border border-garis border-l-4 ${
          tertaut
            ? "border-l-modul-hijau bg-white"
            : "border-l-modul-biru bg-bakrie-latar"
        } p-4 sm:p-5`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-kontrol border px-2 py-0.5 text-xs font-bold leading-5 ${
                  tertaut
                    ? "border-modul-hijau/80 bg-modul-hijau/20 text-tinta"
                    : "border-modul-biru/80 bg-modul-biru/15 text-tinta"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                    tertaut ? "bg-modul-hijau" : "bg-modul-biru"
                  }`}
                />
                {tertaut ? "Tertaut" : "Belum tertaut"}
              </span>
              {tertaut && namaPengguna ? (
                <span className="break-all text-sm font-semibold text-tinta">
                  @{namaPengguna}
                </span>
              ) : null}
            </div>

            <p className="mt-2 text-sm leading-relaxed text-tinta">
              {tertaut
                ? "Pengingat H-3 dan H-1 dikirim ke chat Telegram yang tertaut dan selalu tersedia di dalam aplikasi."
                : "Pengingat dalam aplikasi selalu aktif. Tautkan Telegram untuk menerima pengingat H-3 dan H-1 juga lewat chat bot."}
            </p>
            {tertaut && tertautPadaTeks ? (
              <p className="mt-1 text-xs leading-relaxed text-tinta-lembut">
                Tertaut sejak{" "}
                <strong className="font-semibold text-tinta">
                  {tertautPadaTeks}
                </strong>
                .
              </p>
            ) : null}
          </div>

          {tertaut ? (
            <form action={aksiPutusTautan} className="shrink-0">
              <button
                type="submit"
                disabled={sedangPutus}
                className="inline-flex items-center justify-center rounded-kontrol border border-bakrie-primer/50 bg-white px-3 py-2 text-xs font-bold text-bakrie-primer transition-colors hover:bg-bakrie-primer hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:opacity-60"
              >
                {sedangPutus ? "Memutus…" : "Putuskan tautan"}
              </button>
            </form>
          ) : null}
        </div>

        {statusPutus.pesanError ? (
          <p
            role="alert"
            className="mt-3 rounded-kartu border border-bakrie-primer/40 border-l-4 border-l-bakrie-primer bg-white px-3 py-2 text-xs font-semibold leading-relaxed text-bakrie-maroon"
          >
            {statusPutus.pesanError}
          </p>
        ) : null}
        {statusPutus.pesanSukses ? (
          <p
            role="status"
            className="mt-3 rounded-kartu border border-modul-hijau/80 border-l-4 border-l-modul-hijau bg-modul-hijau/15 px-3 py-2 text-xs font-semibold leading-relaxed text-tinta"
          >
            {statusPutus.pesanSukses}
          </p>
        ) : null}
      </div>

      <div className="rounded-kartu border border-garis bg-bakrie-latar p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-tinta">
              {tertaut
                ? "Ganti atau tautkan ulang chat"
                : "Buat kode tautan sekali pakai"}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-tinta-lembut">
              Kode berlaku 15 menit menurut waktu aplikasi dan hanya dapat
              dipakai satu kali dari chat pribadi Telegram.
            </p>
          </div>
          <form action={aksiBuatKode} className="shrink-0">
            <button
              type="submit"
              disabled={sedangBuatKode}
              className="inline-flex w-full items-center justify-center rounded-kontrol bg-bakrie-primer px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:opacity-70 sm:w-auto"
            >
              {sedangBuatKode
                ? "Membuat kode…"
                : tertaut
                  ? "Buat kode tautan baru"
                  : "Buat kode tautan"}
            </button>
          </form>
        </div>

        {botAktif ? (
          <p className="mt-3 text-xs leading-relaxed text-tinta-lembut">
            Bot Telegram:{" "}
            <code className="rounded-kontrol bg-bakrie-panel px-1.5 py-0.5 font-mono font-semibold text-tinta">
              @{botAktif}
            </code>
          </p>
        ) : null}

        {statusKode.pesanError ? (
          <p
            role="alert"
            className="mt-3 rounded-kartu border border-bakrie-primer/40 border-l-4 border-l-bakrie-primer bg-white px-3 py-2 text-xs font-semibold leading-relaxed text-bakrie-maroon"
          >
            {statusKode.pesanError}
          </p>
        ) : null}

        {statusKode.kode ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-4 rounded-kartu border border-bakrie-primer/40 border-l-4 border-l-bakrie-primer bg-white p-4"
          >
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
              Kode tautan sekali pakai
            </p>
            <p className="mt-1.5 select-all break-all font-mono text-2xl font-bold tracking-[0.12em] text-bakrie-maroon sm:text-3xl">
              {statusKode.kode}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-tinta-lembut">
              Berlaku sampai{" "}
              <strong className="font-semibold text-tinta">
                {statusKode.kedaluwarsaTeks}
              </strong>{" "}
              (15 menit).
            </p>

            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-tinta">
              <li>
                {botAktif ? (
                  <>
                    Buka bot{" "}
                    <strong className="font-semibold">@{botAktif}</strong> di
                    Telegram
                    {statusKode.urlDeepLink
                      ? " atau klik tombol di bawah"
                      : ""}
                    .
                  </>
                ) : (
                  <>Buka bot RemindU di Telegram.</>
                )}
              </li>
              <li>
                Kirim pesan:{" "}
                <code className="select-all rounded-kontrol bg-bakrie-panel px-1.5 py-0.5 font-mono text-xs font-bold text-tinta">
                  /start {statusKode.kode}
                </code>
              </li>
              <li>Muat ulang halaman ini untuk melihat status tautan.</li>
            </ol>

            {statusKode.urlDeepLink ? (
              <a
                href={statusKode.urlDeepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center justify-center rounded-kontrol border border-bakrie-primer bg-bakrie-primer px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer"
              >
                Buka bot Telegram &amp; mulai tautan
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
