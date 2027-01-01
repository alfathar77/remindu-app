"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import type { Pesan } from "@/lib/gemini";
import type { Filter } from "@/lib/ringkasan";
import { tanyaBot } from "./actions";

export function Chatbot({ filter }: { filter: Filter }) {
  const [log, setLog] = useState<Pesan[]>([]);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const router = useRouter();
  const halaman = usePathname();

  async function kirim(data: FormData) {
    const q = String(data.get("q")).trim();
    if (!q) return;
    // Perintah diagram ditangani di sini, tanpa Gemini.
    const pilihan = /tepat/i.test(q) ? "Tepat waktu" : /terlambat|telat/i.test(q) ? "Terlambat" : /belum/i.test(q) ? "Belum masuk" : /semua/i.test(q) ? "" : null;
    if (halaman === "/admin" && pilihan !== null && /diagram|donat|donut/i.test(q)) {
      const p = new URLSearchParams(window.location.search);
      if (pilihan) p.set("sorot", pilihan);
      else p.delete("sorot");
      router.push(`/admin?${p}`, { scroll: false });
      setLog([...log, { role: "user", text: q }, { role: "model", text: pilihan ? `Diagram status sekarang menyorot ${pilihan}.` : "Diagram status menampilkan semua lagi." }]);
      return;
    }
    setSibuk(true);
    setGalat("");
    const riwayat: Pesan[] = [...log, { role: "user", text: q }];
    try {
      const teks = await tanyaBot(riwayat, filter);
      setLog([...riwayat, { role: "model", text: teks }]);
    } catch {
      setGalat("Gagal mengambil jawaban, coba lagi.");
    }
    setSibuk(false);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-bold">✨ Chatbot / Asisten BI</h2>
      <div aria-live="polite" className="my-3 space-y-1 text-sm">
        {log.length ? log.map((p, i) => <p key={i} className="whitespace-pre-wrap">{p.role === "user" ? "Anda" : "Bot"}: {p.text}</p>) : <p>Contoh: “Kelas mana yang paling banyak belum masuk?”</p>}
        {sibuk && <p>Menjawab…</p>}
        {galat && <p>{galat}</p>}
      </div>
      <form action={kirim} className="flex gap-2">
        <input name="q" placeholder="Contoh: Kelas mana yang paling banyak belum masuk?" aria-label="Pertanyaan" maxLength={200} className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 focus:border-[#B91C1C]" />
        <button disabled={sibuk} className="rounded-xl bg-[#B91C1C] px-4 py-2 text-white">Kirim</button>
      </form>
    </section>
  );
}