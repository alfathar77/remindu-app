import { sql } from "drizzle-orm";
import { connection } from "next/server";

import { getDb, isDatabaseConfigured } from "@/db";
import { pesanErrorAman } from "@/lib/errors";
import {
  formatTanggalJam,
  getNowInfo,
  ZONA_WAKTU,
  type InfoWaktu,
} from "@/lib/waktu";

const ACUAN_TABEL = [
  { kolom: "kelas", harapan: 12 },
  { kolom: "tugas", harapan: 233 },
  { kolom: "penugasan", harapan: 4880 },
  { kolom: "pengingat", harapan: 3031 },
  { kolom: "pengumpulan", harapan: 5578 },
  { kolom: "masukan", harapan: 1539 },
] as const;

type KolomTabel = (typeof ACUAN_TABEL)[number]["kolom"];

type BarisCek = {
  database: string;
  versi: string;
} & Record<KolomTabel, number>;

type StatusDb =
  | { status: "ok"; baris: BarisCek }
  | { status: "gagal"; pesan: string }
  | { status: "belum-diatur" };

const formatAngka = new Intl.NumberFormat("id-ID");

function kelasKartu(aksen: string) {
  return `rounded-kartu border border-garis border-l-4 ${aksen} bg-white p-5 shadow-kartu`;
}

export function KerangkaCekKoneksi() {
  return (
    <div className="space-y-4">
      <p className="sr-only" role="status">
        Memeriksa koneksi database…
      </p>
      <div aria-hidden="true" className="grid animate-pulse gap-4 md:grid-cols-2">
        <div className="h-48 rounded-kartu border border-garis bg-white shadow-kartu" />
        <div className="h-48 rounded-kartu border border-garis bg-white shadow-kartu" />
      </div>
      <div
        aria-hidden="true"
        className="h-60 animate-pulse rounded-kartu border border-garis bg-white shadow-kartu"
      />
    </div>
  );
}

export async function HasilCekKoneksi() {
  // Wajib di dalam <Suspense>: jeda sampai ada request nyata, lalu baca env,
  // waktu, dan database pada waktu request (bukan saat build).
  await connection();

  let waktu:
    | { ok: true; info: InfoWaktu }
    | { ok: false; pesan: string };

  try {
    waktu = { ok: true, info: getNowInfo() };
  } catch (error) {
    waktu = { ok: false, pesan: pesanErrorAman(error) };
  }

  let db: StatusDb;
  if (!isDatabaseConfigured()) {
    db = { status: "belum-diatur" };
  } else {
    try {
      const hasil = await getDb().execute<BarisCek>(sql`
        select
          current_database() as database,
          current_setting('server_version') as versi,
          (select count(*)::int from remindu.kelas) as kelas,
          (select count(*)::int from remindu.tugas) as tugas,
          (select count(*)::int from remindu.penugasan) as penugasan,
          (select count(*)::int from remindu.pengingat) as pengingat,
          (select count(*)::int from remindu.pengumpulan) as pengumpulan,
          (select count(*)::int from remindu.masukan) as masukan
      `);
      const baris = hasil.rows[0];
      if (!baris) {
        throw new Error("Query berhasil, tetapi tidak ada baris yang dikembalikan.");
      }
      db = { status: "ok", baris };
    } catch (error) {
      db = {
        status: "gagal",
        pesan: pesanErrorAman(error, "Gagal terhubung ke database."),
      };
    }
  }

  return (
    <div className="space-y-4">
      <section
        aria-label="Status database dan waktu aplikasi"
        className="grid gap-4 md:grid-cols-2"
      >
        {/* Status database */}
        <article
          className={kelasKartu(
            db.status === "ok"
              ? "border-l-modul-hijau"
              : db.status === "gagal"
                ? "border-l-modul-merah"
                : "border-l-modul-kuning",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
                Database
              </p>
              <h2 className="mt-1 text-lg font-bold leading-snug text-tinta">
                Neon Postgres · schema remindu
              </h2>
            </div>
            <span
              className={`shrink-0 rounded-kontrol px-2 py-1 text-xs font-bold ${
                db.status === "ok"
                  ? "bg-modul-hijau text-tinta"
                  : db.status === "gagal"
                    ? "bg-modul-merah text-white"
                    : "bg-modul-kuning text-tinta"
              }`}
            >
              {db.status === "ok"
                ? "Terhubung"
                : db.status === "gagal"
                  ? "Gagal"
                  : "Belum diatur"}
            </span>
          </div>

          {db.status === "ok" ? (
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-tinta-lembut">Nama database</dt>
                <dd className="text-right font-mono text-xs font-semibold text-tinta">
                  {db.baris.database}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-tinta-lembut">Versi PostgreSQL</dt>
                <dd className="text-right font-mono text-xs font-semibold text-tinta">
                  {db.baris.versi}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-tinta-lembut">Akses</dt>
                <dd className="text-right font-semibold text-tinta">
                  Hanya baca (SELECT)
                </dd>
              </div>
            </dl>
          ) : db.status === "gagal" ? (
            <div className="mt-3 space-y-2 text-sm leading-relaxed">
              <p className="break-words text-bakrie-maroon">{db.pesan}</p>
              <p className="text-tinta-lembut">
                Periksa kembali nilai{" "}
                <code className="font-mono text-xs">DATABASE_URL</code> di{" "}
                <code className="font-mono text-xs">.env.local</code>, lalu
                restart server pengembangan. Pastikan host dapat dijangkau dari
                jaringan ini.
              </p>
            </div>
          ) : (
            <div className="mt-3 space-y-2 text-sm leading-relaxed text-tinta-lembut">
              <p>
                <code className="font-mono text-xs text-tinta">
                  DATABASE_URL
                </code>{" "}
                belum diisi. Buka file{" "}
                <code className="font-mono text-xs text-tinta">
                  remindu-app/.env.local
                </code>
                , isi connection string Neon, lalu restart{" "}
                <code className="font-mono text-xs text-tinta">npm run dev</code>
                .
              </p>
              <p>
                Jangan pernah meng-commit{" "}
                <code className="font-mono text-xs text-tinta">.env.local</code>{" "}
                atau membagikan connection string di chat/laporan.
              </p>
            </div>
          )}
        </article>

        {/* Waktu aplikasi */}
        <article
          className={kelasKartu(
            waktu.ok ? "border-l-modul-biru" : "border-l-modul-merah",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
                Waktu aplikasi
              </p>
              <h2 className="mt-1 text-lg font-bold leading-snug text-tinta">
                &ldquo;Sekarang&rdquo; versi RemindU
              </h2>
            </div>
            <span
              className={`shrink-0 rounded-kontrol px-2 py-1 text-xs font-bold ${
                !waktu.ok
                  ? "bg-modul-merah text-white"
                  : waktu.info.sumber === "APP_NOW"
                    ? "bg-modul-biru text-tinta"
                    : "bg-bakrie-panel text-tinta"
              }`}
            >
              {!waktu.ok
                ? "APP_NOW tidak valid"
                : waktu.info.sumber === "APP_NOW"
                  ? "APP_NOW (demo)"
                  : "Jam sistem"}
            </span>
          </div>

          {waktu.ok ? (
            <>
              <p className="mt-4 text-2xl font-bold leading-tight tracking-tight text-tinta">
                {formatTanggalJam(waktu.info.now)}
              </p>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex flex-col gap-0.5">
                  <dt className="text-tinta-lembut">ISO 8601 (UTC)</dt>
                  <dd className="break-all font-mono text-xs text-tinta">
                    {waktu.info.now.toISOString()}
                  </dd>
                </div>
                <div className="flex flex-col gap-0.5">
                  <dt className="text-tinta-lembut">Sumber</dt>
                  <dd className="text-tinta">
                    {waktu.info.sumber === "APP_NOW" ? (
                      <>
                        Override env{" "}
                        <code className="font-mono text-xs">
                          APP_NOW={waktu.info.nilaiAppNow}
                        </code>
                      </>
                    ) : (
                      "Jam sistem (APP_NOW kosong)"
                    )}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs leading-relaxed text-tinta-lembut">
                Zona tampilan {ZONA_WAKTU} (WIB). Semua fitur membaca waktu
                lewat satu fungsi yang sama, jadi mengganti APP_NOW akan
                menggeser status tugas, tenggat, dan pengingat.
              </p>
            </>
          ) : (
            <div className="mt-3 space-y-2 text-sm leading-relaxed">
              <p className="break-words text-bakrie-maroon">{waktu.pesan}</p>
              <p className="text-tinta-lembut">
                Contoh format yang benar:{" "}
                <code className="break-all font-mono text-xs text-tinta">
                  2026-10-15T08:00:00+07:00
                </code>
                . Perbaiki nilai APP_NOW di{" "}
                <code className="font-mono text-xs text-tinta">.env.local</code>{" "}
                lalu restart server.
              </p>
            </div>
          )}
        </article>
      </section>

      {/* Jumlah baris tabel asli */}
      <section className="rounded-kartu border border-garis bg-white p-5 shadow-kartu">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-tinta-lembut">
              Isi database
            </p>
            <h2 className="mt-1 text-lg font-bold text-tinta">
              Jumlah baris tabel asli
            </h2>
          </div>
          <p className="text-xs text-tinta-lembut">
            Acuan data awal Tahap 1
          </p>
        </div>

        {db.status === "ok" ? (
          <ul className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-kartu border border-garis bg-garis sm:grid-cols-3">
            {ACUAN_TABEL.map((tabel) => {
              const jumlah = db.baris[tabel.kolom];
              const sama = jumlah === tabel.harapan;
              return (
                <li key={tabel.kolom} className="bg-white p-4">
                  <p className="break-all font-mono text-xs text-tinta-lembut">
                    remindu.{tabel.kolom}
                  </p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-tinta">
                    {formatAngka.format(jumlah)}
                  </p>
                  <p
                    className={`mt-1 text-xs leading-snug ${
                      sama
                        ? "text-tinta-lembut"
                        : "font-semibold text-bakrie-maroon"
                    }`}
                  >
                    {sama
                      ? `Sesuai acuan (${formatAngka.format(tabel.harapan)})`
                      : `Acuan awal ${formatAngka.format(tabel.harapan)} · sudah ada tambahan`}
                  </p>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-4 rounded-kartu border border-dashed border-garis bg-bakrie-latar p-4 text-sm text-tinta-lembut">
            Jumlah baris akan tampil setelah koneksi database berhasil.
          </p>
        )}

        <p className="mt-3 text-xs leading-relaxed text-tinta-lembut">
          Halaman ini tidak menampilkan isi baris. Tabel tambahan dari tahap
          berikutnya (misalnya mahasiswa dan mata kuliah) tidak mengubah jumlah
          baris enam tabel asli di atas.
        </p>
      </section>
    </div>
  );
}
