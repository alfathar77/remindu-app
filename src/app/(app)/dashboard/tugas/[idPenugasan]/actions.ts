"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { StatusKumpulkan } from "./status-kumpulkan";
import { wajibMahasiswa } from "@/lib/auth";
import {
  formatUkuranBerkas,
  UKURAN_MAKS_BERKAS_BYTE,
  validasiBerkasPengumpulan,
} from "@/lib/berkas-pengumpulan";
import { pesanErrorAman } from "@/lib/errors";
import { simpanPengumpulan } from "@/lib/pengumpulan";
import { getNow } from "@/lib/waktu";

const POLA_ID_PENUGASAN = /^[A-Za-z0-9_-]{1,32}$/;

/**
 * Server Action "Kumpulkan tugas" dari halaman detail tugas.
 *
 * Validasi ulang di server (mahasiswa login, kepemilikan penugasan, ukuran,
 * ekstensi, isi berkas) lalu `simpanPengumpulan` mencatat pengumpulan
 * `Berhasil` + berkas secara atomik. Pengumpulan hanya sekali; setelah sukses
 * pengguna diarahkan kembali ke halaman detail dengan penanda `?unggah=berhasil`.
 */
export async function kumpulkanTugas(
  _statusSebelumnya: StatusKumpulkan,
  formData: FormData,
): Promise<StatusKumpulkan> {
  const mahasiswa = await wajibMahasiswa();

  const idPenugasanMentah = formData.get("idPenugasan");
  const idPenugasan =
    typeof idPenugasanMentah === "string" ? idPenugasanMentah : "";
  if (!POLA_ID_PENUGASAN.test(idPenugasan)) {
    return { pesanError: "Tugas tidak ditemukan." };
  }

  const berkasMentah = formData.get("berkas");
  if (!(berkasMentah instanceof File)) {
    return { pesanError: "Pilih berkas yang akan dikumpulkan." };
  }

  const validasi = validasiBerkasPengumpulan({
    nama: berkasMentah.name,
    ukuran: berkasMentah.size,
  });
  if (!validasi.ok) {
    return { pesanError: validasi.pesan };
  }

  let isiBase64: string;
  try {
    const buffer = Buffer.from(await berkasMentah.arrayBuffer());
    if (buffer.byteLength <= 0) {
      return { pesanError: "Berkas kosong atau tidak dapat dibaca." };
    }
    if (buffer.byteLength > UKURAN_MAKS_BERKAS_BYTE) {
      return {
        pesanError: `Ukuran berkas ${formatUkuranBerkas(buffer.byteLength)} melebihi batas maksimal 2 MB.`,
      };
    }
    if (buffer.byteLength !== validasi.berkas.ukuranByte) {
      return {
        pesanError: "Ukuran berkas tidak sesuai saat dibaca. Coba pilih ulang berkas.",
      };
    }
    isiBase64 = buffer.toString("base64");
  } catch (error) {
    console.error(
      "[kumpulkan] Gagal membaca berkas:",
      pesanErrorAman(error, "kesalahan baca berkas"),
    );
    return {
      pesanError: "Berkas tidak dapat dibaca. Coba pilih ulang berkas.",
    };
  }

  let now: Date;
  try {
    now = getNow();
  } catch (error) {
    console.error(
      "[kumpulkan] Waktu aplikasi tidak valid:",
      pesanErrorAman(error, "APP_NOW tidak valid"),
    );
    return {
      pesanError:
        "Pengumpulan belum dapat diproses karena waktu aplikasi di server tidak valid.",
    };
  }

  try {
    const hasil = await simpanPengumpulan({
      idMahasiswa: mahasiswa.idMahasiswa,
      idPenugasan,
      namaBerkas: validasi.berkas.namaBerkas,
      tipeBerkas: validasi.berkas.tipeBerkas,
      ukuranByte: validasi.berkas.ukuranByte,
      isiBase64,
      now,
    });

    if (!hasil.ok) {
      if (hasil.alasan === "sudah-dikumpulkan") {
        return {
          pesanError:
            "Tugas ini sudah dikumpulkan sebelumnya. Unggah ulang tidak tersedia.",
        };
      }
      return { pesanError: "Tugas tidak ditemukan untuk akun Anda." };
    }
  } catch (error) {
    console.error(
      "[kumpulkan] Gagal menyimpan pengumpulan:",
      pesanErrorAman(error, "kesalahan database"),
    );
    return {
      pesanError:
        "Gagal menyimpan pengumpulan. Coba lagi beberapa saat lagi.",
    };
  }

  revalidatePath("/dashboard", "layout");
  revalidatePath(`/dashboard/tugas/${idPenugasan}`);
  redirect(
    `/dashboard/tugas/${encodeURIComponent(idPenugasan)}?unggah=berhasil`,
  );
}
