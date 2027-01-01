import type { KanalNotifikasi } from "./tipe";

/**
 * Kanal dalam aplikasi: tidak ada panggilan jaringan.
 *
 * Pencatatan baris `notifikasi` beserta outbox `dalam_aplikasi` berstatus
 * `terkirim` dilakukan orkestrator dalam batch atomik yang sama, sehingga
 * pengingat langsung tampil di dashboard tanpa langkah pengiriman tambahan.
 */
export const kanalDalamAplikasi: KanalNotifikasi = {
  nama: "dalam_aplikasi",
  async kirim() {
    return { status: "terkirim" };
  },
};
