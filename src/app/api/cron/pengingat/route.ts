import { createHash, timingSafeEqual } from "node:crypto";

import { pesanErrorAman } from "@/lib/errors";
import { jalankanSiklusPengingat } from "@/lib/notifikasi/orkestrator";
import { getNow } from "@/lib/waktu";

/**
 * Endpoint cron pengingat otomatis H-3/H-1.
 *
 * Dilindungi `Authorization: Bearer <CRON_SECRET>` (Vercel Cron mengirim header
 * ini otomatis bila env `CRON_SECRET` diatur). Respons hanya berisi ringkasan
 * jumlah; tidak pernah memuat token, chat_id, atau detail error mentah.
 */

function samaAman(nilaiA: string, nilaiB: string): boolean {
  const hashA = createHash("sha256").update(nilaiA, "utf8").digest();
  const hashB = createHash("sha256").update(nilaiB, "utf8").digest();
  return timingSafeEqual(hashA, hashB);
}

function responsJson(
  data: Record<string, unknown>,
  status = 200,
): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "no-store" },
  });
}

async function tanganiCron(request: Request): Promise<Response> {
  const rahasia = process.env.CRON_SECRET?.trim();
  if (!rahasia) {
    return responsJson(
      { ok: false, error: "Endpoint cron belum dikonfigurasi." },
      503,
    );
  }

  const otorisasi = request.headers.get("authorization") ?? "";
  if (!samaAman(otorisasi, `Bearer ${rahasia}`)) {
    return responsJson({ ok: false, error: "Tidak diizinkan." }, 401);
  }

  try {
    const now = getNow();
    const ringkasan = await jalankanSiklusPengingat(now);
    return responsJson({ ok: true, ...ringkasan });
  } catch (error) {
    console.error(
      "[cron-pengingat] Gagal menjalankan siklus:",
      pesanErrorAman(error, "kesalahan server"),
    );
    return responsJson(
      { ok: false, error: "Gagal menjalankan siklus pengingat." },
      500,
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return tanganiCron(request);
}

export async function POST(request: Request): Promise<Response> {
  return tanganiCron(request);
}
