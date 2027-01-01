import Link from "next/link";
import { Suspense } from "react";
import { ambilFakta } from "@/lib/admin";
import { wajibAdmin } from "@/lib/auth";
import { hitung, saring, status, waktuLokal, type Filter } from "@/lib/ringkasan";

type Params = Filter & { periode?: string; status?: string; cari?: string; hal?: string };
type Props = { searchParams: Promise<Params> };

const PER_HALAMAN = 50;
const LABEL = {
  tepat: ["Tepat waktu", "#ECFDF5", "#047857", "#FFFFFF"],
  terlambat: ["Terlambat", "#F1F5F9", "#334155", "#FCA5A5"],
  belum: ["Belum masuk", "#FFFBEB", "#B45309", "#F59E0B"],
  aktif: ["Aktif", "#EFF6FF", "#1D4ED8", "#CBD5E1"],
} as const;

export default function HalamanDetail({ searchParams }: Props) {
  return <Suspense fallback={<p>Memuat…</p>}><Isi searchParams={searchParams} /></Suspense>;
}

async function Isi({ searchParams }: Props) {
  await wajibAdmin();
  const params = await searchParams;
  const { periode = "", status: pilih = "", cari = "", hal = "1", ...filter } = params;
  const semua = saring(await ambilFakta(), filter).filter((f) => waktuLokal(f.tenggat).startsWith(periode));
  const h = hitung(semua);
  const kata = cari.trim().toLowerCase();
  const data = semua
    .filter((f) => (!pilih || status(f) === pilih) && (!kata || `${f.id} ${f.tugas} ${f.kelas} ${f.jenis}`.toLowerCase().includes(kata)))
    .sort((a, b) => +a.tenggat - +b.tenggat || a.id.localeCompare(b.id));
  const jumlahHal = Math.max(1, Math.ceil(data.length / PER_HALAMAN));
  const ke = Math.min(jumlahHal, Math.max(1, Math.floor(Number(hal)) || 1));
  const baris = data.slice((ke - 1) * PER_HALAMAN, ke * PER_HALAMAN);

  const url = (ubah: Record<string, string>) =>
    `/admin/detail?${new URLSearchParams(Object.entries({ ...params, hal: "", ...ubah }).filter(([, v]) => v) as [string, string][])}`;
  const pil = "rounded-full border px-4 py-2 text-sm";

  return (
    <>
      <Link href="/admin" className="underline">← Kembali</Link>
      <section className="rounded-2xl p-5 text-white" style={{ background: "#7F1D1D" }}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs">Daftar Penugasan {periode}</p><h1 className="text-3xl font-bold">{h.total} penugasan</h1></div>
          <div><p className="text-3xl font-bold">{h.terlambat + h.belum}</p><p className="text-xs">terlambat + belum masuk</p></div>
        </div>
        <div className="my-3 flex overflow-hidden rounded-full" style={{ height: 10 }}>
          {Object.entries(LABEL).map(([k, v]) => (
            <span key={k} style={{ width: `${h.total ? (h[k as keyof typeof LABEL] / h.total) * 100 : 0}%`, background: v[3] }} />
          ))}
        </div>
        <div className="flex flex-wrap gap-4 text-xs">
          {Object.entries(LABEL).map(([k, v]) => (
            <span key={k} className="flex items-center gap-2">
              <span className="rounded-full" style={{ width: 8, height: 8, background: v[3] }} />{v[0]} {h[k as keyof typeof LABEL]}
            </span>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        {[["", "Semua"], ...Object.entries(LABEL).map(([k, v]) => [k, v[0]])].map(([k, label]) => (
          <Link key={k} href={url({ status: k })} className={`${pil} ${pilih === k ? "border-red-200 bg-[#B91C1C] text-white" : "border-slate-200 bg-white"}`}>{label}</Link>
        ))}
        <form action="/admin/detail" className="flex min-w-0 flex-1 gap-2">
          {Object.entries({ ...filter, periode, status: pilih }).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
          <input name="cari" defaultValue={cari} aria-label="Cari" placeholder="Cari ID, tugas, kelas…" className={`${pil} min-w-0 flex-1 border-slate-200 bg-white`} />
          <button className={`${pil} border-slate-200 bg-white`}>Cari</button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600"><tr>{["ID", "Tugas", "Kelas", "Jenis", "Tenggat", "Status"].map((x) => <th key={x} className="p-3">{x}</th>)}</tr></thead>
          <tbody>
            {baris.map((f) => {
              const [label, latar, warna] = LABEL[status(f)];
              return (
                <tr key={f.id} className="border-t border-slate-100 hover:bg-slate-50">
                  {[f.id, f.tugas, f.kelas, f.jenis, f.tenggat.toLocaleDateString("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" })].map((v, i) => <td key={i} className="p-3">{v}</td>)}
                  <td className="p-3"><span className="whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold" style={{ background: latar, color: warna }}>● {label}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!data.length && <p className="p-4 text-sm">Tidak ada penugasan yang cocok.</p>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span>{data.length} baris · halaman {ke} dari {jumlahHal}</span>
        <span className="flex gap-2">
          {ke > 1 && <Link href={url({ hal: String(ke - 1) })} className={`${pil} border-slate-200 bg-white`}>← Sebelumnya</Link>}
          {ke < jumlahHal && <Link href={url({ hal: String(ke + 1) })} className={`${pil} border-red-200 bg-[#B91C1C] text-white`}>Berikutnya →</Link>}
        </span>
      </div>
    </>
  );
}