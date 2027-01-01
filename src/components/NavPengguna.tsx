"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TAB_NAVIGASI = [
  {
    href: "/dashboard",
    label: "Beranda",
    cocok: (pathname: string) => pathname === "/dashboard",
  },
  {
    href: "/dashboard/tugas",
    label: "Daftar Tugas",
    cocok: (pathname: string) =>
      pathname === "/dashboard/tugas" || pathname.startsWith("/dashboard/tugas/"),
  },
  {
    href: "/dashboard/profil",
    label: "Profil",
    cocok: (pathname: string) =>
      pathname === "/dashboard/profil" ||
      pathname.startsWith("/dashboard/profil/"),
  },
] as const;

/** Tab navigasi area mahasiswa; status aktif mengikuti pathname saat ini. */
export function NavPengguna() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi ruang mahasiswa"
      className="border-t border-white/20 bg-bakrie-primer-gelap"
    >
      <ul className="mx-auto flex w-full max-w-5xl items-center gap-1 px-4 sm:px-6">
        {TAB_NAVIGASI.map((tab) => {
          const aktif = tab.cocok(pathname);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={aktif ? "page" : undefined}
                className={`inline-flex items-center border-b-[3px] px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white sm:px-4 ${
                  aktif
                    ? "border-white text-white"
                    : "border-transparent text-white/80 hover:border-white/40 hover:bg-white/10 hover:text-white"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
