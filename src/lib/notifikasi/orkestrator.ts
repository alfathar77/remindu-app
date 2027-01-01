import "server-only";

import { and, asc, eq, lt, or, sql } from "drizzle-orm";

import { getDb } from "@/db";
import {
  mataKuliah,
  notifikasi,
  notifikasiKanal,
  penugasanMahasiswa,
  tugas,
  tugasDetail,
  telegramMahasiswa,
} from "@/db/schema";

import { DAFTAR_JENIS_PENGINGAT, JENDELA_PENGINGAT, type JenisPengingat } from "./jenis";
import { kanalTelegram } from "./kanal/telegram";
import type { HasilKirim, KanalNotifikasi, PesanNotifikasi } from "./kanal/tipe";
import { susunTeksPengingat } from "./pesan";

/**
 * Orkestrator pengingat otomatis (server-only).
 *
 * Satu siklus:
 * 1. Untuk tiap jenis (H3 lalu H1), satu pernyataan SQL atomik membuat
 *    `notifikasi` + outbox `dalam_aplikasi` (terkirim) + outbox `telegram`
 *    (menunggu, hanya bila mahasiswa punya tautan Telegram aktif).
 *    `ON CONFLICT DO NOTHING` pada kunci unik membuat siklus idempoten dan aman
 *    dipanggil ganda/bersamaan.
 * 2. Outbox Telegram diproses dengan klaim atomik `status = 'mengirim'`
 *    (`percobaan = percobaan + 1`) sehingga dua pemanggil tidak mengirim pesan
 *    yang sama dua kali. Galat sementara diulang maksimal 3 percobaan; galat
 *    permanen tidak diulang.
 *
 * Tidak ada token/chat_id yang dikembalikan atau dicatat oleh modul ini.
 */

export const MAKS_PERCOBAAN_TELEGRAM = 3;
const BATAS_KANDIDAT_PER_JENIS = 500;
const BATAS_OUTBOX_PER_SIKLUS = 100;

export type RingkasanJenisPengingat = {
  kandidat: number;
  baru: number;
  dalamAplikasi: number;
  telegramDiantrikan: number;
};

export type RingkasanTelegram = {
  diproses: number;
  terkirim: number;
  gagal: number;
  dilewati: number;
};

export type RingkasanSiklusPengingat = {
  waktu: string;
  perJenis: Record<JenisPengingat, RingkasanJenisPengingat>;
  totalNotifikasiBaru: number;
  kanalDalamAplikasi: number;
  telegramDiantrikan: number;
  telegram: RingkasanTelegram;
};

export type OpsiSiklusPengingat = {
  /** Kanal Telegram pengganti (untuk pengujian dengan server tiruan). */
  kanalTelegram?: KanalNotifikasi;
};

type BarisHasilInsert = {
  kandidat: number | string | null;
  baru: number | string | null;
  dalam_aplikasi: number | string | null;
  telegram: number | string | null;
};

async function buatNotifikasiJenis(
  jenis: JenisPengingat,
  now: Date,
): Promise<RingkasanJenisPengingat> {
  const db = getDb();
  const jendela = JENDELA_PENGINGAT[jenis];
  const batasBawah = new Date(now.getTime() + jendela.sisaMinMs);
  const batasAtas = new Date(now.getTime() + jendela.sisaMaksMs);

  // Satu pernyataan = satu transaksi implisit; seluruh CTE data-modifying
  // dieksekusi atomik oleh PostgreSQL.
  const hasil = await db.execute<BarisHasilInsert>(sql`
    WITH kandidat AS (
      SELECT pm.id_penugasan, tm.chat_id
      FROM remindu.penugasan_mahasiswa pm
      INNER JOIN remindu.tugas t ON t.id_tugas = pm.id_tugas
      LEFT JOIN remindu.telegram_mahasiswa tm
        ON tm.id_mahasiswa = pm.id_mahasiswa AND tm.aktif = true
      WHERE t.waktu_terbit <= ${now}
        AND t.tenggat > ${batasBawah}
        AND t.tenggat <= ${batasAtas}
        AND NOT EXISTS (
          SELECT 1
          FROM remindu.pengumpulan p
          WHERE p.id_penugasan = pm.id_penugasan
            AND p.hasil = 'Berhasil'
            AND p.waktu_unggah <= ${now}
        )
        AND NOT EXISTS (
          SELECT 1
          FROM remindu.notifikasi n
          WHERE n.id_penugasan = pm.id_penugasan
            AND n.jenis = ${jenis}
        )
      ORDER BY t.tenggat ASC, pm.id_penugasan ASC
      LIMIT ${BATAS_KANDIDAT_PER_JENIS}
    ),
    baru AS (
      INSERT INTO remindu.notifikasi (id_notifikasi, id_penugasan, jenis, dibuat_pada)
      SELECT 'N-' || k.id_penugasan || '-' || ${jenis}, k.id_penugasan, ${jenis}, ${now}
      FROM kandidat k
      ON CONFLICT (id_penugasan, jenis) DO NOTHING
      RETURNING id_notifikasi, id_penugasan
    ),
    kanal_aplikasi AS (
      INSERT INTO remindu.notifikasi_kanal
        (id, id_notifikasi, kanal, status, percobaan, bisa_diulang, waktu_kirim)
      SELECT 'NK-' || b.id_penugasan || '-' || ${jenis} || '-dalam_aplikasi',
             b.id_notifikasi, 'dalam_aplikasi', 'terkirim', 1, false, ${now}
      FROM baru b
      ON CONFLICT (id_notifikasi, kanal) DO NOTHING
      RETURNING id
    ),
    kanal_telegram AS (
      INSERT INTO remindu.notifikasi_kanal
        (id, id_notifikasi, kanal, status, percobaan, bisa_diulang)
      SELECT 'NK-' || b.id_penugasan || '-' || ${jenis} || '-telegram',
             b.id_notifikasi, 'telegram', 'menunggu', 0, true
      FROM baru b
      INNER JOIN kandidat k ON k.id_penugasan = b.id_penugasan
      WHERE k.chat_id IS NOT NULL
      ON CONFLICT (id_notifikasi, kanal) DO NOTHING
      RETURNING id
    )
    SELECT
      (SELECT count(*)::int FROM kandidat) AS kandidat,
      (SELECT count(*)::int FROM baru) AS baru,
      (SELECT count(*)::int FROM kanal_aplikasi) AS dalam_aplikasi,
      (SELECT count(*)::int FROM kanal_telegram) AS telegram
  `);

  const baris = hasil.rows[0];
  return {
    kandidat: Number(baris?.kandidat ?? 0),
    baru: Number(baris?.baru ?? 0),
    dalamAplikasi: Number(baris?.dalam_aplikasi ?? 0),
    telegramDiantrikan: Number(baris?.telegram ?? 0),
  };
}

type BarisOutboxTelegram = {
  idKanal: string;
  idNotifikasi: string;
  idPenugasan: string;
  jenis: string;
  idMahasiswa: string;
  judul: string;
  kodeMk: string;
  namaMk: string;
  tenggat: Date;
  chatId: string | null;
};

async function klaimKanalTelegram(idKanal: string): Promise<number | null> {
  const db = getDb();
  const baris = await db
    .update(notifikasiKanal)
    .set({
      status: "mengirim",
      percobaan: sql`${notifikasiKanal.percobaan} + 1`,
    })
    .where(
      and(
        eq(notifikasiKanal.id, idKanal),
        eq(notifikasiKanal.kanal, "telegram"),
        lt(notifikasiKanal.percobaan, MAKS_PERCOBAAN_TELEGRAM),
        or(
          eq(notifikasiKanal.status, "menunggu"),
          and(
            eq(notifikasiKanal.status, "gagal"),
            eq(notifikasiKanal.bisaDiulang, true),
          ),
        ),
      ),
    )
    .returning({ percobaan: notifikasiKanal.percobaan });

  return baris[0]?.percobaan ?? null;
}

async function selesaikanKanalTelegram(
  idKanal: string,
  hasil: HasilKirim,
  now: Date,
): Promise<void> {
  const db = getDb();
  await db
    .update(notifikasiKanal)
    .set(
      hasil.status === "terkirim"
        ? {
            status: "terkirim",
            bisaDiulang: false,
            waktuKirim: now,
            idPesanKanal: hasil.idPesanKanal ?? null,
            galat: null,
          }
        : hasil.status === "dilewati"
          ? {
              status: "dilewati",
              bisaDiulang: false,
              waktuKirim: now,
              idPesanKanal: null,
              galat: hasil.alasan,
            }
          : {
              status: "gagal",
              bisaDiulang: hasil.bisaDiulang,
              waktuKirim: now,
              idPesanKanal: null,
              galat: hasil.galat,
            },
    )
    .where(
      and(
        eq(notifikasiKanal.id, idKanal),
        eq(notifikasiKanal.status, "mengirim"),
      ),
    );
}

async function kirimSatuOutboxTelegram(
  baris: BarisOutboxTelegram,
  kanal: KanalNotifikasi,
  now: Date,
): Promise<"terkirim" | "gagal" | "dilewati" | null> {
  let percobaan = await klaimKanalTelegram(baris.idKanal);
  if (percobaan === null) return null;

  while (true) {
    let hasil: HasilKirim;
    if (!baris.chatId) {
      hasil = {
        status: "dilewati",
        alasan: "Telegram belum ditautkan.",
      };
    } else {
      const pesan: PesanNotifikasi = {
        idNotifikasi: baris.idNotifikasi,
        idPenugasan: baris.idPenugasan,
        jenis: baris.jenis === "H3" ? "H3" : "H1",
        idMahasiswa: baris.idMahasiswa,
        judulTugas: baris.judul,
        namaMataKuliah: baris.namaMk,
        tenggat: baris.tenggat,
        teks: susunTeksPengingat(
          {
            kodeMk: baris.kodeMk,
            namaMk: baris.namaMk,
            judul: baris.judul,
            tenggat: baris.tenggat,
          },
          now,
        ),
      };

      try {
        hasil = await kanal.kirim(pesan, {
          idMahasiswa: baris.idMahasiswa,
          chatIdTelegram: baris.chatId,
        });
      } catch {
        // Jangan pernah meneruskan pesan error mentah dari kanal ke DB/log:
        // bisa saja memuat token bot. Kanal bawaan sudah menangkap galatnya;
        // ini hanya jaring pengaman untuk kanal pengganti.
        hasil = {
          status: "gagal",
          galat: "Kesalahan internal kanal Telegram.",
          bisaDiulang: true,
        };
      }
    }

    if (hasil.status === "gagal" && hasil.bisaDiulang) {
      if (percobaan < MAKS_PERCOBAAN_TELEGRAM) {
        // Tandai gagal sementara agar klaim berikutnya (di sini atau siklus
        // berikutnya) boleh mencoba lagi selama percobaan < batas.
        const db = getDb();
        await db
          .update(notifikasiKanal)
          .set({
            status: "gagal",
            bisaDiulang: true,
            waktuKirim: now,
            idPesanKanal: null,
            galat: hasil.galat,
          })
          .where(
            and(
              eq(notifikasiKanal.id, baris.idKanal),
              eq(notifikasiKanal.status, "mengirim"),
            ),
          );

        const ulang = await klaimKanalTelegram(baris.idKanal);
        if (ulang === null) {
          // Diklaim pemanggil lain; biarkan pemanggil itu yang menuntaskan.
          return null;
        }
        percobaan = ulang;
        continue;
      }

      // Percobaan habis: status akhir gagal, tidak akan diklaim lagi karena
      // percobaan sudah mencapai batas.
      await selesaikanKanalTelegram(baris.idKanal, hasil, now);
      return "gagal";
    }

    await selesaikanKanalTelegram(baris.idKanal, hasil, now);
    return hasil.status;
  }
}

async function prosesOutboxTelegram(
  now: Date,
  kanal: KanalNotifikasi,
): Promise<RingkasanTelegram> {
  const db = getDb();
  const ringkasan: RingkasanTelegram = {
    diproses: 0,
    terkirim: 0,
    gagal: 0,
    dilewati: 0,
  };

  const daftar = await db
    .select({
      idKanal: notifikasiKanal.id,
      idNotifikasi: notifikasi.idNotifikasi,
      idPenugasan: notifikasi.idPenugasan,
      jenis: notifikasi.jenis,
      idMahasiswa: penugasanMahasiswa.idMahasiswa,
      judul: tugasDetail.judul,
      kodeMk: mataKuliah.kodeMk,
      namaMk: mataKuliah.namaMk,
      tenggat: tugas.tenggat,
      chatId: telegramMahasiswa.chatId,
    })
    .from(notifikasiKanal)
    .innerJoin(notifikasi, eq(notifikasi.idNotifikasi, notifikasiKanal.idNotifikasi))
    .innerJoin(
      penugasanMahasiswa,
      eq(penugasanMahasiswa.idPenugasan, notifikasi.idPenugasan),
    )
    .innerJoin(tugas, eq(tugas.idTugas, penugasanMahasiswa.idTugas))
    .innerJoin(tugasDetail, eq(tugasDetail.idTugas, tugas.idTugas))
    .innerJoin(mataKuliah, eq(mataKuliah.idMk, tugasDetail.idMk))
    .leftJoin(
      telegramMahasiswa,
      and(
        eq(telegramMahasiswa.idMahasiswa, penugasanMahasiswa.idMahasiswa),
        eq(telegramMahasiswa.aktif, true),
      ),
    )
    .where(
      and(
        eq(notifikasiKanal.kanal, "telegram"),
        lt(notifikasiKanal.percobaan, MAKS_PERCOBAAN_TELEGRAM),
        or(
          eq(notifikasiKanal.status, "menunggu"),
          and(
            eq(notifikasiKanal.status, "gagal"),
            eq(notifikasiKanal.bisaDiulang, true),
          ),
        ),
      ),
    )
    .orderBy(asc(notifikasi.dibuatPada), asc(notifikasiKanal.id))
    .limit(BATAS_OUTBOX_PER_SIKLUS);

  for (const baris of daftar) {
    const hasil = await kirimSatuOutboxTelegram(baris, kanal, now);
    if (hasil === null) continue;
    ringkasan.diproses += 1;
    ringkasan[hasil] += 1;
  }

  return ringkasan;
}

/**
 * Jalankan satu siklus pengingat lengkap pada waktu `now` (dari `getNow()`).
 * Aman dipanggil berulang/bersamaan; pemanggilan kedua tidak membuat
 * notifikasi atau mengirim Telegram ganda.
 */
export async function jalankanSiklusPengingat(
  now: Date,
  opsi: OpsiSiklusPengingat = {},
): Promise<RingkasanSiklusPengingat> {
  const perJenis = {} as Record<JenisPengingat, RingkasanJenisPengingat>;
  for (const jenis of DAFTAR_JENIS_PENGINGAT) {
    perJenis[jenis] = await buatNotifikasiJenis(jenis, now);
  }

  const telegram = await prosesOutboxTelegram(
    now,
    opsi.kanalTelegram ?? kanalTelegram,
  );

  const nilaiJenis = Object.values(perJenis);
  return {
    waktu: now.toISOString(),
    perJenis,
    totalNotifikasiBaru: nilaiJenis.reduce((jumlah, item) => jumlah + item.baru, 0),
    kanalDalamAplikasi: nilaiJenis.reduce(
      (jumlah, item) => jumlah + item.dalamAplikasi,
      0,
    ),
    telegramDiantrikan: nilaiJenis.reduce(
      (jumlah, item) => jumlah + item.telegramDiantrikan,
      0,
    ),
    telegram,
  };
}
