import { createHash, timingSafeEqual } from "node:crypto";

import { pesanErrorAman } from "@/lib/errors";
import { prosesUpdateTelegram } from "@/lib/notifikasi/webhook";
import { getNow } from "@/lib/waktu";

/**
 * Webhook Telegram Bot API.
 *
 * Permintaan wajib menyertakan header `X-Telegram-Bot-Api-Secret-Token` yang
 * cocok dengan env `TELEGRAM_WEBHOOK_SECRET`. Bila secret belum diatur, endpoint
 * menolak (503) agar tidak pernah menerima update tanpa verifikasi.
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

export async function POST(request: Request): Promise<Response> {
  const rahasia = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (!rahasia) {
    return responsJson(
      { ok: false, error: "Webhook Telegram belum dikonfigurasi." },
      503,
    );
  }

  const tokenHeader =
    request.headers.get("x-telegram-bot-api-secret-token") ?? "";
  if (!tokenHeader || !samaAman(tokenHeader, rahasia)) {
    return responsJson({ ok: false, error: "Tidak diizinkan." }, 401);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return responsJson({ ok: false, error: "Payload tidak valid." }, 400);
  }

  try {
    const now = getNow();
    await prosesUpdateTelegram(payload, now);
    return responsJson({ ok: true });
  } catch (error) {
    console.error(
      "[telegram-webhook] Gagal memproses pembaruan:",
      pesanErrorAman(error, "kesalahan server"),
    );
    return responsJson(
      { ok: false, error: "Gagal memproses pembaruan." },
      500,
    );
  }
}
