import { Suspense } from "react";
import { ambilFakta } from "@/lib/admin";
import { wajibAdmin } from "@/lib/auth";
import { hitung, persenTepat } from "@/lib/ringkasan";

export default function HalamanKelas() {
  return <Suspense fallback={<p>Memuat…</p>}><Isi /></Suspense>;
}

async function Isi() {
  await wajibAdmin();
  const data = await ambilFakta();
  const daftar = [...new Set(data.map((f) => f.kelas))].sort();
  return (
    <>
      <h1 className="text-2xl font-bold">Kelas</h1>
      <p className="text-sm">Ringkasan per kelas, tanpa identitas mahasiswa.</p>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold">Perbandingan tepat waktu per kelas (%)</h2>
        <div className="mt-4 flex h-56 items-end gap-2 overflow-x-auto">
          {daftar.map((k) => {
            const p = persenTepat(data.filter((f) => f.kelas === k));
            return (
              <div key={k} className="flex h-full min-w-12 flex-1 flex-col items-center justify-end text-xs">
                <b className="text-[#B91C1C]">{p}</b>
                <div className="w-full rounded-t-md bg-[#B91C1C]" style={{ height: `${p * 0.8}%` }} />
                <span className="mt-1 h-8 text-center text-slate-600">{k}</span>
              </div>
            );
          })}
        </div>
      </section>
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <table className="w-full text-left text-sm">
          <thead><tr>{["Kelas", "Tugas", "Penugasan", "Tepat waktu", "Terlambat", "Belum masuk"].map((x) => <th key={x} className="p-3">{x}</th>)}</tr></thead>
          <tbody>
            {daftar.map((k) => {
              const isi = data.filter((f) => f.kelas === k);
              const h = hitung(isi);
              return (
                <tr key={k} className="border-t border-slate-100 hover:bg-slate-50">
                  {[k, new Set(isi.map((f) => f.tugas)).size, h.total, <span key="p" className="flex items-center gap-2">{persenTepat(isi)}%<span className="h-2 w-28 rounded-full bg-slate-200"><span className="block h-2 rounded-full bg-[#B91C1C]" style={{ width: `${persenTepat(isi)}%` }} /></span></span>, h.terlambat, h.belum].map((v, i) => <td key={i} className="p-3">{v}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
