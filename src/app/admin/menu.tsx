"use client";

import { Presentation, ClipboardCheck, GraduationCap, LayoutDashboard, Sparkles, TrendingUp } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const MENU = [
  [LayoutDashboard, "/admin", "Ringkasan Sistem"],
  [Presentation, "/admin/cerita", "Ringkasan Cerita"],
  [ClipboardCheck, "/admin/detail", "Daftar Penugasan"],
  [Sparkles, "/admin/asisten", "Asisten BI"],
  [TrendingUp, "/admin/evaluasi", "Analitik & Model"],
  [GraduationCap, "/admin/kelas", "Kelas"],
] as const;

export function Menu() {
  const aktif = usePathname();
  return (
    <nav aria-label="Menu admin" className="flex flex-col gap-1">
      {MENU.map(([Ikon, href, label]) => (
        <Link key={href} href={href} aria-current={aktif === href ? "page" : undefined}
          className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-medium ${aktif === href ? "bg-[#B91C1C] text-white shadow-md" : "text-slate-600 hover:bg-[#FEF2F2]"}`}>
          <Ikon size={18} strokeWidth={1.75} />{label}
        </Link>
      ))}
    </nav>
  );
}
