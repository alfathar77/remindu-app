"use client";

import { useActionState, useId, useState } from "react";

import {
  ATRIBUT_ACCEPT_BERKAS,
  formatUkuranBerkas,
  validasiBerkasPengumpulan,
} from "@/lib/berkas-pengumpulan";

import { kumpulkanTugas } from "./actions";
import { STATUS_KUMPULKAN_AWAL } from "./status-kumpulkan";

/**
 * Form unggah berkas tugas (satu kali kumpul). Validasi ukuran/format
 * dilakukan di klien untuk umpan balik cepat dan diulang di server.
 */
export function FormKumpulkanTugas({
  idPenugasan,
  terlambat,
}: {
  idPenugasan: string;
  terlambat: boolean;
}) {
  const [status, formAction, sedangProses] = useActionState(
    kumpulkanTugas,
    STATUS_KUMPULKAN_AWAL,
  );
  const [galatLokal, setGalatLokal] = useState<string | null>(null);
  const [ringkasanBerkas, setRingkasanBerkas] = useState<string | null>(null);
  const idGalat = useId();
  const galat = galatLokal ?? status.pesanError;

  return (
    <form action={formAction} className="mt-4 space-y-4">
      <input type="hidden" name="idPenugasan" value={idPenugasan} />

      {terlambat ? (
        <div className="rounded-kartu border border-modul-oranye/70 border-l-4 border-l-modul-oranye bg-modul-oranye/15 px-4 py-3 text-sm leading-relaxed text-tinta">
          Tenggat sudah lewat. Pengumpulan tetap dapat dilakukan dan akan
          tercatat sebagai{" "}
          <strong className="font-bold">Terlambat dikumpulkan</strong>.
        </div>
      ) : null}

      {galat ? (
        <div
          id={idGalat}
          role="alert"
          className="rounded-kartu border border-bakrie-primer/40 border-l-4 border-l-bakrie-primer bg-white px-4 py-3 text-sm font-semibold leading-relaxed text-bakrie-maroon shadow-kartu"
        >
          {galat}
        </div>
      ) : null}

      <div>
        <label htmlFor="berkas" className="block text-sm font-bold text-tinta">
          Berkas tugas
        </label>
        <input
          id="berkas"
          name="berkas"
          type="file"
          required
          accept={ATRIBUT_ACCEPT_BERKAS}
          disabled={sedangProses}
          onChange={(event) => {
            const berkas = event.target.files?.[0];
            if (!berkas) {
              setGalatLokal(null);
              setRingkasanBerkas(null);
              return;
            }
            const hasil = validasiBerkasPengumpulan({
              nama: berkas.name,
              ukuran: berkas.size,
            });
            if (!hasil.ok) {
              setGalatLokal(hasil.pesan);
              setRingkasanBerkas(
                `${berkas.name} (${formatUkuranBerkas(berkas.size)})`,
              );
              return;
            }
            setGalatLokal(null);
            setRingkasanBerkas(
              `${hasil.berkas.namaBerkas} (${formatUkuranBerkas(hasil.berkas.ukuranByte)})`,
            );
          }}
          aria-invalid={galat ? true : undefined}
          aria-describedby={galat ? idGalat : "bantuan-berkas"}
          className="mt-1.5 block w-full cursor-pointer rounded-kontrol border border-garis bg-white text-sm text-tinta file:mr-3 file:cursor-pointer file:border-0 file:border-r file:border-garis file:bg-bakrie-panel file:px-4 file:py-2.5 file:text-sm file:font-bold file:text-tinta hover:file:bg-bakrie-panel/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:opacity-60"
        />
        <p
          id="bantuan-berkas"
          className="mt-1.5 text-xs leading-relaxed text-tinta-lembut"
        >
          Format: PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, TXT, ZIP, PNG, JPG/JPEG.
          Maksimal 2 MB. Pengumpulan hanya dapat dilakukan satu kali.
        </p>
        {ringkasanBerkas ? (
          <p className="mt-1 break-all text-xs font-semibold text-tinta">
            Dipilih: {ringkasanBerkas}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={sedangProses || Boolean(galatLokal)}
        className="inline-flex items-center justify-center rounded-kontrol bg-bakrie-primer px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:opacity-60"
      >
        {sedangProses ? "Mengunggah…" : "Kumpulkan tugas"}
      </button>
    </form>
  );
}
