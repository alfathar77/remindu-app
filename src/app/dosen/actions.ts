"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type {
  StatusPicuPengingat,
  StatusTerbitkan,
} from "@/app/dosen/status";
import { wajibDosen } from "@/lib/auth";
import { terbitkanTugasBaru } from "@/lib/dosen";
import { pesanErrorAman } from "@/lib/errors";
import { jalankanSiklusPengingat } from "@/lib/notifikasi/orkestrator";
import {
  apakahJenisTugasBaru,
  ESTIMASI_JAM_MAKS,
  ESTIMASI_JAM_MIN,
  normalisasiJudul,
  parseEstimasiJam,
  parseTenggatWib,
  POLA_ID_KELAS_MK,
  validasiJudulTugas,
  validasiTenggatTugas,
} from "@/lib/validasi-tugas-baru";
import { formatTanggalJam, getNow } from "@/lib/waktu";

/**
 * Server Action ruang dosen: terbitkan tugas baru ke kelas yang diampu.
 * Validasi input diulang di server; kepemilikan kelas & keunikan judul
 * diperiksa atomik di database oleh `terbitkanTugasBaru`.
 */
export async function terbitkanTugas(
  _statusSebelumnya: StatusTerbitkan,
  formData: FormData,
): Promise<StatusTerbitkan> {
  const dosen = await wajibDosen();

  const ambilTeks = (nama: string): string => {
    const nilai = formData.get(nama);
    return typeof nilai === "string" ? nilai : "";
  };

  const idKelas = ambilTeks("idKelas").trim();
  const idMk = ambilTeks("idMk").trim();
  const jenis = ambilTeks("jenis").trim();
  const judulMentah = ambilTeks("judul");
  const tenggatLokal = ambilTeks("tenggatLokal").trim();
  const estimasiMentah = ambilTeks("estimasiJam").trim();

  if (!POLA_ID_KELAS_MK.test(idKelas) || !POLA_ID_KELAS_MK.test(idMk)) {
    return { pesanError: "Kelas atau mata kuliah tidak valid." };
  }
  if (!apakahJenisTugasBaru(jenis)) {
    return { pesanError: "Jenis tugas tidak valid." };
  }
  if (judulMentah.length > 500) {
    return { pesanError: "Judul tugas terlalu panjang." };
  }
  const galatJudul = validasiJudulTugas(judulMentah);
  if (galatJudul) {
    return { pesanError: galatJudul };
  }

  const tenggat = parseTenggatWib(tenggatLokal);
  if (!tenggat.ok) {
    return { pesanError: tenggat.pesan };
  }

  const estimasiJam = parseEstimasiJam(estimasiMentah);
  if (estimasiJam === null) {
    return {
      pesanError: `Estimasi pengerjaan harus bilangan bulat ${ESTIMASI_JAM_MIN}–${ESTIMASI_JAM_MAKS} jam.`,
    };
  }

  let now: Date;
  try {
    now = getNow();
  } catch (error) {
    console.error(
      "[dosen] Waktu aplikasi tidak valid:",
      pesanErrorAman(error, "APP_NOW tidak valid"),
    );
    return {
      pesanError:
        "Penerbitan belum dapat diproses karena waktu aplikasi di server tidak valid.",
    };
  }

  const galatTenggat = validasiTenggatTugas(tenggat.tanggal, now);
  if (galatTenggat) {
    return { pesanError: galatTenggat };
  }

  let hasil;
  try {
    hasil = await terbitkanTugasBaru({
      idDosen: dosen.idDosen,
      idKelas,
      idMk,
      jenis,
      judul: normalisasiJudul(judulMentah),
      tenggat: tenggat.tanggal,
      estimasiJam,
      now,
    });
  } catch (error) {
    console.error(
      "[dosen] Gagal menerbitkan tugas:",
      pesanErrorAman(error, "kesalahan database"),
    );
    return {
      pesanError: "Gagal menerbitkan tugas. Coba lagi beberapa saat lagi.",
    };
  }

  if (!hasil.ok) {
    return { pesanError: hasil.pesan };
  }

  revalidatePath("/dosen");
  revalidatePath("/dashboard", "layout");
  redirect(`/dosen?terbit=${encodeURIComponent(hasil.idTugas)}`);
}

/**
 * Server Action "Jalankan Pengingat Sekarang" di ruang dosen.
 *
 * Hanya untuk sesi dosen yang valid (`wajibDosen()`; tanpa sesi → /login,
 * sesi mahasiswa → /dashboard). Menjalankan satu siklus pengingat H-3/H-1
 * yang sama dengan cron `/api/cron/pengingat` memakai `getNow()`, tanpa
 * melibatkan `CRON_SECRET` di sisi klien. Siklus bersifat idempoten dan
 * mengembalikan ringkasan jumlah untuk ditampilkan di halaman.
 */
export async function picuPengingatManual(
  _statusSebelumnya: StatusPicuPengingat,
  _formData: FormData,
): Promise<StatusPicuPengingat> {
  // Argumen standar useActionState; aksi ini tidak menerima input dari klien.
  void _statusSebelumnya;
  void _formData;

  await wajibDosen();

  let now: Date;
  try {
    now = getNow();
  } catch (error) {
    console.error(
      "[picu-pengingat] Waktu aplikasi tidak valid:",
      pesanErrorAman(error, "APP_NOW tidak valid"),
    );
    return {
      pesanError:
        "Pengingat belum dapat dijalankan karena waktu aplikasi di server tidak valid.",
      ringkasan: null,
    };
  }

  let hasil;
  try {
    hasil = await jalankanSiklusPengingat(now);
  } catch (error) {
    console.error(
      "[picu-pengingat] Gagal menjalankan siklus pengingat:",
      pesanErrorAman(error, "kesalahan server"),
    );
    return {
      pesanError:
        "Gagal menjalankan siklus pengingat. Coba lagi beberapa saat lagi.",
      ringkasan: null,
    };
  }

  revalidatePath("/dosen");
  revalidatePath("/dashboard", "layout");

  return {
    pesanError: null,
    ringkasan: {
      waktuTeks: formatTanggalJam(now),
      h3Baru: hasil.perJenis.H3.baru,
      h1Baru: hasil.perJenis.H1.baru,
      totalNotifikasiBaru: hasil.totalNotifikasiBaru,
      telegramDiantrikan: hasil.telegramDiantrikan,
      telegramDiproses: hasil.telegram.diproses,
      telegramTerkirim: hasil.telegram.terkirim,
      telegramGagal: hasil.telegram.gagal,
      telegramDilewati: hasil.telegram.dilewati,
    },
  };
}
