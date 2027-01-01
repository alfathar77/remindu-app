import { CircleCheck, Clock, Cpu, Inbox } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import hasil from "@/data/prediksi.json";
import { ambilFakta } from "@/lib/admin";
import { wajibAdmin } from "@/lib/auth";
import { hitung, saring, waktuLokal, persenTepat, BATAS, type Filter } from "@/lib/ringkasan";
import { Chatbot } from "./chatbot";

type Params = Filter & { tahun?: string; bulan?: string; sorot?: string };
type Props = { searchParams: Promise<Params> };

export default function HalamanAdmin({ searchParams }: Props) {
  return <Suspense fallback={<p>Memuat data…</p>}><Isi searchParams={searchParams} /></Suspense>;
}

async function Isi({ searchParams }: Props) {
  await wajibAdmin();
  const { tahun, bulan, sorot, ...filter } = await searchParams;
  const data = saring(await ambilFakta(), filter);
  const h = hitung(data);
  const jatuhTempo = h.total - h.aktif;
  const kartu = [
    ["Tepat waktu", `${persenTepat(data)}%`, "/admin/cerita", CircleCheck],
    ["Terlambat", h.terlambat, "/admin/cerita", Clock],
    ["Belum masuk", h.belum, "/admin/cerita", Inbox],
    ["R² XGBoost (data uji)", hasil.model.r2.toFixed(2), "/admin/evaluasi", Cpu],
  ] as const;

  // Drill: tahun → bulan → tanggal. Awalan "2026-03" menentukan tingkat yang tampil.
  const awalan = tahun ? (bulan ? `${tahun}-${bulan}` : tahun) : "";
  const panjang = tahun ? (bulan ? 10 : 7) : 4;
  const kunci = [...new Set(data.map((f) => waktuLokal(f.tenggat)).filter((t) => t.startsWith(awalan)).map((t) => t.slice(0, panjang)))].sort();
  const batang = kunci.map((k) => ({ k, ...hitung(data.filter((f) => waktuLokal(f.tenggat).startsWith(k))) }));
  const maks = Math.max(1, ...batang.map((b) => b.total));
  const url = (extra: Record<string, string>) =>
    `?${new URLSearchParams({ ...Object.fromEntries(Object.entries(filter).filter(([, v]) => v)), ...extra })}`;
  const kolom = "mt-1 block h-10 rounded-xl border border-slate-200 bg-white px-3";
  // Donat memakai pembagi yang sama dengan kartu: hanya yang sudah jatuh tempo.
  const jt = hitung(data.filter((f) => f.tenggat <= BATAS));
  const bagian = (n: number) => (jt.total ? (n / jt.total) * 100 : 0);
  const status = [["Tepat waktu", jt.tepat, "#B91C1C"], ["Terlambat", jt.terlambat, "#334155"], ["Belum masuk", jt.belum, "#CBD5E1"]] as const;
  const pilih = status.find(([label]) => label === sorot);
  let sudut = 0;
  const cincin = status.map(([label, n, w]) => `${pilih && label !== sorot ? "#F1F5F9" : w} ${sudut}% ${(sudut += bagian(n))}%`).join(",");

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm text-slate-600">Dashboard BI</p><h1 className="text-3xl font-bold">Ringkasan Sistem</h1></div>
      <form className="flex flex-wrap items-end gap-3 text-sm">
        <label>Tenggat dari <input type="date" name="dari" defaultValue={filter.dari} className={kolom} /></label>
        <label>sampai <input type="date" name="sampai" defaultValue={filter.sampai} className={kolom} /></label>
        <label>ID tugas <input name="tugas" defaultValue={filter.tugas} className={kolom} /></label>
        <button className="h-10 rounded-xl bg-[#B91C1C] px-4 font-semibold text-white">Terapkan</button>
      </form>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {kartu.map(([label, nilai, href, Ikon]) => (
          <Link key={label} href={href} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-red-200">
            <p className="flex items-center gap-3 text-sm text-slate-600"><span className="rounded-lg bg-[#FEF2F2] p-2 text-[#B91C1C]"><Ikon size={20} /></span>{label}</p>
            <div className="my-3 flex items-center justify-between">
              <p className="text-3xl font-bold">{nilai}</p>
              {label === "Tepat waktu" && (
                <span aria-hidden className="grid h-12 w-12 place-items-center rounded-full" style={{ background: `conic-gradient(#B91C1C ${persenTepat(data)}%, #E2E8F0 0)` }}>
                  <span className="h-8 w-8 rounded-full bg-white" />
                </span>
              )}
            </div>
            <p className="text-xs font-medium text-[#B91C1C]">{href.endsWith("evaluasi") ? "Evaluasi" : "Data Storytelling"} →</p>
          </Link>
        ))}
      </div>
      <p className="rounded-xl border border-red-200 bg-[#FEF2F2] px-5 py-3 text-sm">{h.total} penugasan · {jatuhTempo} sudah jatuh tempo · {h.unggahGagal} unggah gagal · {h.ingatGagal} pengingat gagal</p>
      <div className="grid gap-5 lg:grid-cols-3">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-sm lg:col-span-2">
        <h2 className="font-bold">Penugasan per {tahun ? (bulan ? "tanggal" : "bulan") : "tahun"} {awalan}</h2>
        {tahun && <Link className="underline" href={url(bulan ? { tahun } : {})}>↑ Drill up</Link>}
        {batang.map((b) => (
          <div key={b.k} className="mt-2 flex items-center gap-2">
            <Link className="w-24 underline" href={b.k.length === 10 ? `/admin/detail${url({ periode: b.k })}` : url(b.k.length === 4 ? { tahun: b.k } : { tahun: b.k.slice(0, 4), bulan: b.k.slice(5) })}>{b.k}</Link>
            <div className="h-4 flex-1"><div className="h-4 rounded-r-md bg-[#B91C1C]" style={{ width: `${(b.total / maks) * 100}%` }} /></div>
            <span className="w-12 text-right">{b.total}</span>
            <Link className="underline" href={`/admin/detail${url({ periode: b.k })}`}>Detail →</Link>
          </div>
        ))}
      </section>
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm text-sm">
        <h2 className="font-bold">Distribusi Status</h2>
        <div className="mx-auto my-4 grid h-44 w-44 place-items-center rounded-full" style={{ background: `conic-gradient(${cincin})` }}>
          <div className="grid h-28 w-28 place-content-center rounded-full bg-white text-center"><b className="text-xl">{pilih ? pilih[1] : jt.total}</b>{pilih ? pilih[0] : "Jatuh tempo"}</div>
        </div>
        {status.map(([label, n, warna]) => (
          <p key={label} className="flex items-center gap-2" style={{ opacity: pilih && label !== sorot ? 0.35 : 1 }}><span className="h-3 w-3 rounded-full" style={{ background: warna }} />{label}<b className="ml-auto">{bagian(n).toFixed(1)}%</b></p>
        ))}
      </section>
      </div>
      <Chatbot key={JSON.stringify(filter)} filter={filter} />
    </>
  );
}