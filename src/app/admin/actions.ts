"use server";

import hasil from "@/data/prediksi.json";
import { ambilFakta } from "@/lib/admin";
import { wajibAdmin } from "@/lib/auth";
import { tanyaGemini, type Pesan } from "@/lib/gemini";
import { ringkasData, saring, type Filter } from "@/lib/ringkasan";

export async function tanyaBot(riwayat: Pesan[], filter: Filter) {
  await wajibAdmin();
  // Riwayat datang dari browser: batasi jumlah dan panjangnya.
  const aman = riwayat.slice(-9).map((p): Pesan => ({
    role: p.role === "model" ? "model" : "user",
    text: String(p.text).slice(0, 2000),
  }));
  const data = {
    filter,
    ...ringkasData(saring(await ambilFakta(), filter)),
    modelPrediksiJamSampaiUnggah: { xgboost: hasil.model, baselineMedian: hasil.median, jumlah: hasil.n },
  };
  return tanyaGemini(data, aman);
}
