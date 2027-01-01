"use client";

import { BookOpen, Menu as Garis3, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

export function Sidebar({ children }: { children: ReactNode }) {
  const halaman = usePathname();
  // Menu HP menutup sendiri saat halaman berganti.
  const [dibukaDi, setDibukaDi] = useState<string | null>(null);
  const buka = dibukaDi === halaman;

  return (
    <aside className="sticky top-0 z-20 flex max-h-dvh flex-col gap-4 overflow-y-auto border-b border-slate-200 bg-white p-4 md:h-dvh md:w-64 md:shrink-0 md:border-b-0 md:border-r">
      <div className="flex items-center gap-3">
        <span className="rounded-xl bg-[#B91C1C] p-2 text-white"><BookOpen size={24} /></span>
        <div><p className="text-xl font-bold">RemindU</p><p className="text-xs text-slate-600">Sistem Monitoring</p></div>
        <button type="button" onClick={() => setDibukaDi(buka ? null : halaman)} aria-expanded={buka}
          aria-label={buka ? "Tutup menu" : "Buka menu"} className="ml-auto cursor-pointer rounded-xl border border-slate-200 p-2 md:hidden">
          {buka ? <X size={22} /> : <Garis3 size={22} />}
        </button>
      </div>
      <div onClick={(e) => { if ((e.target as HTMLElement).closest("a")) setDibukaDi(null); }}
        className={`${buka ? "flex" : "hidden"} flex-col gap-4 md:flex md:flex-1`}>
        <div className="flex items-center gap-3 rounded-xl bg-[#FEF2F2] p-3 text-sm">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#B91C1C] font-bold text-white">A</span>
          <span><b>Admin</b><br />Dashboard BI</span>
        </div>
        {children}
      </div>
    </aside>
  );
}
