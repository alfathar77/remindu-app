import Link from "next/link";
import { Suspense } from "react";
import { ambilFakta } from "@/lib/admin";
import { wajibAdmin } from "@/lib/auth";
import { persenTepat } from "@/lib/ringkasan";

export default function HalamanCerita() {
  return <Suspense fallback={<p>Memuat…</p>}><Isi /></Suspense>;
}

async function Isi() {
  await wajibAdmin();
  const data = await ambilFakta();
  const grup = [0, 1, 2, 3, 4].map((n) => {
    const isi = data.filter((f) => (n === 4 ? f.tugasLain >= 4 : f.tugasLain === n));
    return { label: n === 4 ? "4+" : String(n), persen: persenTepat(isi), jumlah: isi.length };
  });
  return (
    <>
      <Link href="/admin" className="underline">← Kembali</Link>
      <p className="text-sm">Data Storytelling · data simulasi</p>
      <h1 className="text-2xl font-bold">Saat tugas menumpuk, ketepatan waktu turun dari {grup[0].persen}% ke {grup[4].persen}%</h1>
      <section className="rounded-kontrol border border-garis bg-white p-4">
        <h2 className="text-sm">Persentase tepat waktu menurut jumlah tugas lain</h2>
        {grup.map((g) => (
          <div key={g.label} className="mt-2 flex items-center gap-2 text-sm">
            <span className="w-24">{g.label} tugas lain</span>
            <div className="h-6 flex-1"><div className="h-6 bg-bakrie-primer" style={{ width: `${g.persen}%` }} /></div>
            <b>{g.persen}%</b><span className="w-20 text-right">n={g.jumlah}</span>
          </div>
        ))}
      </section>
      <p><b>Arti bagi pengambil keputusan:</b> risiko terlambat tidak merata. Penugasan dengan banyak tugas lain perlu mendapat perhatian lebih dulu.</p>
      <p><b>Usulan:</b> uji pengingat lebih awal untuk mahasiswa dengan 3 tugas lain atau lebih, lalu bandingkan ketepatannya.</p>
      <p className="text-sm">Ini hubungan pada data, belum membuktikan sebab-akibat.</p>
    </>
  );
}
