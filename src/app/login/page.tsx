import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { LogoBakrie } from "@/components/LogoBakrie";
import { getPeranSesiValid } from "@/lib/auth";

import { FormLogin } from "./form-login";

export const metadata = {
  title: "Masuk",
};

const AKUN_CONTOH = [
  { email: "mhs001@remindu.test", kelas: "Data A" },
  { email: "mhs085@remindu.test", kelas: "Bisnis A" },
  { email: "mhs169@remindu.test", kelas: "Teknologi A" },
] as const;

const AKUN_DOSEN_CONTOH = [
  { email: "dosen.data@remindu.test", bidang: "Data A–D" },
  { email: "dosen.bisnis@remindu.test", bidang: "Bisnis A–D" },
  { email: "dosen.teknologi@remindu.test", bidang: "Teknologi A–D" },
] as const;

export default function LoginPage() {
  return (
    <div className="grid min-h-dvh flex-1 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
      {/* Panel kiri: identitas RemindU */}
      <aside className="relative flex flex-col justify-between overflow-hidden bg-bakrie-latar-login px-6 py-7 text-white sm:px-10 lg:px-12 lg:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rotate-12 border-[10px] border-bakrie-primer/50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 -rotate-6 border-[10px] border-modul-biru/20"
        />

        <div className="relative">
          <div className="flex items-center gap-3">
            <LogoBakrie />
            <div className="leading-tight">
              <p className="text-xl font-bold tracking-tight">RemindU</p>
              <p className="text-xs text-white/85">
                Pengingat tugas mahasiswa
              </p>
            </div>
            <span className="ml-1 shrink-0 rounded-kontrol border border-white/50 bg-white/10 px-2 py-1 text-xs font-semibold uppercase tracking-wider text-white">
              MVP
            </span>
          </div>

          <h2 className="mt-8 max-w-md text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:mt-12 lg:text-4xl">
            Tugas kuliah lebih terkendali, tenggat tidak lagi terlewat.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-white/85 sm:text-base">
            MVP aplikasi e-learning mahasiswa dengan data simulasi. Masuk
            memakai akun dummy untuk membuka ruang mahasiswa atau ruang dosen.
          </p>

          <ul className="mt-6 hidden space-y-2.5 text-sm text-white/90 sm:block lg:mt-8">
            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 shrink-0 bg-modul-biru"
              />
              Sesi login aman: cookie HttpOnly bertanda tangan, berlaku 8 jam.
            </li>
            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 shrink-0 bg-modul-kuning"
              />
              Semua waktu ditampilkan dalam zona Asia/Jakarta (WIB).
            </li>
            <li className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-1.5 h-2 w-2 shrink-0 bg-modul-hijau"
              />
              Data simulasi untuk MVP, bukan data mahasiswa asli.
            </li>
          </ul>
        </div>

        <p className="relative mt-8 border-t border-white/20 pt-4 text-xs leading-relaxed text-white/75">
          Bukan portal resmi Universitas Bakrie. Semua akun dan data di sini
          adalah data simulasi.
        </p>
      </aside>

      {/* Panel kanan: form login */}
      <main className="flex flex-col items-center justify-center bg-bakrie-latar px-4 py-8 sm:px-8 lg:px-12 lg:py-12">
        <div className="w-full max-w-md">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-bakrie-primer">
            Masuk · Mahasiswa atau dosen
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-tinta sm:text-3xl">
            Masuk ke RemindU
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-tinta-lembut sm:text-base">
            Gunakan email dan kata sandi akun dummy yang terdaftar di database
            simulasi. Mahasiswa diarahkan ke ruang mahasiswa, dosen ke ruang
            dosen.
          </p>

          <Suspense fallback={<KerangkaFormLogin />}>
            <PanelLogin />
          </Suspense>
        <a href="/api/auth/google" className="mt-5 block rounded-kontrol border border-garis bg-white px-4 py-3 text-center font-bold">
          Sign in with Google (dashboard BI)
        </a>

          <section
            aria-label="Akun demo"
            className="mt-6 rounded-kartu border border-garis border-l-4 border-l-modul-biru bg-white p-4 shadow-kartu"
          >
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
              Akun demo
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-tinta">
              Sandi semua akun:{" "}
              <code className="break-all rounded-kontrol bg-bakrie-panel px-1.5 py-0.5 font-mono text-xs font-bold text-bakrie-primer">
                RemindU-Demo-2026
              </code>
            </p>

            <p className="mt-3 text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
              Mahasiswa
            </p>
            <ul className="mt-1.5 space-y-1 text-xs text-tinta">
              {AKUN_CONTOH.map((akun) => (
                <li key={akun.email} className="flex flex-wrap gap-x-2">
                  <code className="break-all font-mono font-semibold text-tinta">
                    {akun.email}
                  </code>
                  <span className="text-tinta-lembut">
                    ({akun.kelas})
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-3 text-xs font-bold uppercase tracking-[0.12em] text-tinta-lembut">
              Dosen (3 bidang)
            </p>
            <ul className="mt-1.5 space-y-1 text-xs text-tinta">
              {AKUN_DOSEN_CONTOH.map((akun) => (
                <li key={akun.email} className="flex flex-wrap gap-x-2">
                  <code className="break-all font-mono font-semibold text-tinta">
                    {akun.email}
                  </code>
                  <span className="text-tinta-lembut">
                    ({akun.bidang})
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-2.5 text-xs leading-relaxed text-tinta-lembut">
              Total 252 akun mahasiswa dummy:{" "}
              <code className="font-mono text-tinta">mhs001@remindu.test</code>{" "}
              s.d.{" "}
              <code className="font-mono text-tinta">mhs252@remindu.test</code>{" "}
              (21 akun per kelas).
            </p>
          </section>

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs leading-relaxed text-tinta-lembut">
            <Link
              href="/"
              className="font-semibold text-bakrie-primer underline decoration-bakrie-primer/40 underline-offset-2 hover:text-bakrie-primer-gelap"
            >
              ← Kembali ke beranda
            </Link>
            <span aria-hidden="true">·</span>
            <span>
              Halaman diagnostik:{" "}
              <Link
                href="/cek-koneksi"
                className="font-semibold text-bakrie-primer underline decoration-bakrie-primer/40 underline-offset-2 hover:text-bakrie-primer-gelap"
              >
                Cek koneksi database
              </Link>
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

async function PanelLogin() {
  await connection();

  let peran: "mahasiswa" | "dosen" | "admin" | null = null;
  try {
    peran = await getPeranSesiValid();
  } catch {
    // Halaman login tetap tampil walau database/sesi bermasalah.
    peran = null;
  }
  if (peran === "admin") redirect("/admin");
  if (peran === "dosen") redirect("/dosen");
  if (peran === "mahasiswa") redirect("/dashboard");

  return <FormLogin />;
}

function KerangkaFormLogin() {
  return (
    <div className="mt-6 space-y-5">
      <p className="sr-only" role="status">
        Memuat formulir masuk…
      </p>
      <div aria-hidden="true" className="space-y-5">
        <div className="space-y-2">
          <div className="h-4 w-16 animate-pulse rounded-kontrol bg-bakrie-panel" />
          <div className="h-11 w-full animate-pulse rounded-kontrol bg-bakrie-panel" />
        </div>
        <div className="space-y-2">
          <div className="h-4 w-24 animate-pulse rounded-kontrol bg-bakrie-panel" />
          <div className="h-11 w-full animate-pulse rounded-kontrol bg-bakrie-panel" />
        </div>
        <div className="h-11 w-full animate-pulse rounded-kontrol bg-bakrie-panel" />
      </div>
    </div>
  );
}
