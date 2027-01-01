import Link from "next/link";
import { Suspense } from "react";
import hasil from "@/data/prediksi.json";
import { wajibAdmin } from "@/lib/auth";

export default function HalamanEvaluasi() {
  return <Suspense fallback={<p>Memuat…</p>}><Isi /></Suspense>;
}

async function Isi() {
  await wajibAdmin();
  const titik = hasil.baris.filter((b) => b.set === "uji" && b.aktual !== null) as { id: string; prediksi: number; aktual: number }[];
  const maks = Math.max(...titik.flatMap((b) => [b.aktual, b.prediksi]));
  const x = (v: number) => 40 + (v / maks) * 340;
  const y = (v: number) => 360 - (v / maks) * 340;
  const galat = [...titik].sort((a, b) => Math.abs(b.prediksi - b.aktual) - Math.abs(a.prediksi - a.aktual))[0];
  const tanpa = hasil.baris.find((b) => b.aktual === null);
  const f = (v: number) => v.toFixed(2);
  return (
    <>
      <Link href="/admin" className="underline">← Kembali</Link>
      <h1 className="text-xl font-bold">Evaluasi prediksi jam sampai unggahan berhasil</h1>
      <p className="text-sm">Data simulasi. Latih s.d. Agustus 2026 ({hasil.n.latih}), uji September–November ({hasil.n.uji}).</p>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {(["mae", "rmse", "mape", "r2"] as const).map((k) => (
          <div key={k} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-semibold">{k === "r2" ? "R²" : k.toUpperCase()}</p>
            <p className="text-3xl font-bold text-[#B91C1C]">{f(hasil.model[k])}{k === "mape" && "%"}</p>
            <p className="text-xs text-slate-600">Median latih: {f(hasil.median[k])}{k === "mape" && "%"}</p>
          </div>
        ))}
      </div>
      <p className="text-sm">MAE: rata-rata prediksi meleset {f(hasil.model.mae)} jam.</p>
      <div className="grid gap-5 lg:grid-cols-3">
      <svg viewBox="0 0 400 400" role="img" aria-label="Plot aktual terhadap prediksi" className="w-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-xs lg:col-span-2">
        {[0.25, 0.5, 0.75, 1].map((n) => <path key={n} d={`M40 ${y(n * maks)}H380M${x(n * maks)} 20V360`} stroke="#E2E8F0" />)}
        <path d="M40 20V360H380" fill="none" stroke="gray" />
        <path d="M40 360L380 20" stroke="gray" strokeDasharray="4" />
        {titik.map((b) => <circle key={b.id} cx={x(b.aktual)} cy={y(b.prediksi)} r="2.5" fill="#B91C1C" opacity="0.55"><title>{`${b.id}: aktual ${b.aktual}, prediksi ${b.prediksi}`}</title></circle>)}
        <text x="180" y="390">Aktual (jam), 0–{Math.round(maks)}</text>
        <text transform="translate(20 240) rotate(-90)">Prediksi (jam)</text>
      </svg>
      <div className="space-y-5">
      <p className="rounded-xl border-l-4 border-l-[#B91C1C] bg-white p-4">Galat terbesar: {galat.id}, aktual {galat.aktual} jam, prediksi {galat.prediksi} jam.</p>
      {tanpa && <p className="rounded-xl border-l-4 border-l-[#B91C1C] bg-white p-4">Tanpa aktual: {tanpa.id}, prediksi {tanpa.prediksi} jam (belum ada unggahan berhasil, tidak diisi nol).</p>}
      </div>
      </div>
    </>
  );
}
