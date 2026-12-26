import { Suspense } from "react";

import { KartuKesalahanData } from "@/components/KartuKesalahanData";
import { wajibMahasiswa } from "@/lib/auth";
import { pesanErrorAman } from "@/lib/errors";
import {
  ambilTautanTelegram,
  ambilUsernameBotTelegram,
  type TautanTelegramPublik,
} from "@/lib/notifikasi/telegram";
import {
  formatTanggalJam,
  getNowInfo,
  type InfoWaktu,
} from "@/lib/waktu";

import { FormTelegram } from "./form-telegram";

export const metadata = {
  title: "Profil",
};

export default function ProfilPage() {
  return (
    <Suspense fallback={<KerangkaProfil />}>
      <IsiProfil />
    </Suspense>
  );
}

async function IsiProfil() {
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

  let tautan: TautanTelegramPublik;
  try {
    tautan = await ambilTautanTelegram(mahasiswa.idMahasiswa);
  } catch (error) {
    console.error(
      "[profil] Gagal memuat tautan Telegram:",
      pesanErrorAman(error, "kesalahan database"),
    );
    return (
      <KartuKesalahanData
        judul="Profil belum dapat dimuat"
        pesan={pesanErrorAman(error, "Gagal terhubung ke database.")}
      />
    );
  }

  const usernameBot = ambilUsernameBotTelegram();
  const tertautPadaTeks =
    tautan.tertaut && tautan.tertautPada
      ? formatTanggalJam(tautan.tertautPada)
      : null;

  return (
    <div className="space-y-7">
      <header className="max-w-3xl">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-bakrie-primer">
          Akun mahasiswa · Prototipe
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta sm:text-3xl">
          Profil
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-tinta-lembut sm:text-base">
          Kelola identitas dan tautan Telegram untuk pengingat tugas. Data per{" "}
          <strong className="font-semibold text-tinta">
            {formatTanggalJam(waktu.now)}
          </strong>
          {waktu.sumber === "APP_NOW"
            ? " (APP_NOW · simulasi)"
            : " (jam sistem)"}
          .
        </p>
      </header>

      <section aria-labelledby="judul-identitas" className="space-y-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
            Akun
          </p>
          <h2
            id="judul-identitas"
            className="mt-0.5 text-lg font-bold text-tinta"
          >
            Identitas mahasiswa
          </h2>
        </div>

        <div className="rounded-kartu border border-garis border-l-4 border-l-bakrie-primer bg-white p-5 shadow-kartu">
          <dl className="grid gap-x-6 gap-y-3.5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                Nama
              </dt>
              <dd className="mt-0.5 font-semibold text-tinta">
                {mahasiswa.nama}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                Email
              </dt>
              <dd className="mt-0.5 break-all font-semibold text-tinta">
                {mahasiswa.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                Kelas
              </dt>
              <dd className="mt-0.5 font-semibold text-tinta">
                {mahasiswa.kelas}
              </dd>
              <dd className="text-xs text-tinta-lembut">{mahasiswa.bidang}</dd>
            </div>
            <div>
              <dt className="text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
                ID mahasiswa
              </dt>
              <dd className="mt-1">
                <code className="rounded-kontrol bg-bakrie-panel px-1.5 py-0.5 font-mono text-xs font-semibold text-tinta">
                  {mahasiswa.idMahasiswa}
                </code>
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <section aria-labelledby="judul-tautan-telegram" className="space-y-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
            Notifikasi
          </p>
          <h2
            id="judul-tautan-telegram"
            className="mt-0.5 text-lg font-bold text-tinta"
          >
            Tautan Telegram
          </h2>
        </div>

        <div className="rounded-kartu border border-garis bg-white p-4 shadow-kartu sm:p-5">
          <FormTelegram
            tertaut={tautan.tertaut}
            namaPengguna={tautan.namaPengguna}
            tertautPadaTeks={tertautPadaTeks}
            usernameBot={usernameBot}
          />
        </div>
      </section>

      <section
        aria-labelledby="judul-aturan-pengingat"
        className="rounded-kartu border border-garis bg-white p-5 shadow-kartu"
      >
        <h2
          id="judul-aturan-pengingat"
          className="text-sm font-bold text-tinta"
        >
          Cara kerja pengingat otomatis
        </h2>
        <ul className="mt-3 space-y-2 text-sm leading-relaxed text-tinta-lembut">
          <li className="flex gap-2">
            <span
              aria-hidden="true"
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-modul-oranye"
            />
            <span>
              <strong className="font-semibold text-tinta">H-3</strong> dibuat
              saat sisa waktu menuju tenggat lebih dari 24 jam sampai 72 jam,
              dan tugas belum dikumpulkan.
            </span>
          </li>
          <li className="flex gap-2">
            <span
              aria-hidden="true"
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-bakrie-primer"
            />
            <span>
              <strong className="font-semibold text-tinta">H-1</strong> dibuat
              saat sisa waktu menuju tenggat 24 jam atau kurang, dan tugas belum
              dikumpulkan.
            </span>
          </li>
          <li className="flex gap-2">
            <span
              aria-hidden="true"
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-modul-hijau"
            />
            <span>
              Pengingat dalam aplikasi selalu tercatat. Pengingat Telegram hanya
              dikirim bila akun tertaut; bila belum, kanal Telegram ditandai
              dilewati tanpa memengaruhi pengingat dalam aplikasi.
            </span>
          </li>
        </ul>
      </section>
    </div>
  );
}

function KerangkaProfil() {
  return (
    <div className="space-y-7">
      <p className="sr-only" role="status">
        Memuat profil…
      </p>
      <div aria-hidden="true" className="space-y-7">
        <div className="space-y-2.5">
          <div className="h-4 w-44 animate-pulse rounded-kontrol bg-bakrie-panel" />
          <div className="h-8 w-40 animate-pulse rounded-kartu bg-bakrie-panel" />
          <div className="h-4 w-full max-w-xl animate-pulse rounded-kontrol bg-bakrie-panel" />
        </div>
        <div className="h-40 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu" />
        <div className="h-72 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu" />
      </div>
    </div>
  );
}
