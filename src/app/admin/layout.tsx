import { Plus_Jakarta_Sans } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { TombolKeluar } from "@/components/TombolKeluar";
import { Menu } from "./menu";
import { Sidebar } from "./sidebar";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"] });

export default function LayoutAdmin({ children }: { children: ReactNode }) {
  return (
    <div className={`${jakarta.className} min-h-dvh bg-[#F8F9FA] tabular-nums text-slate-900 md:flex`}>
      <Suspense>
        <Sidebar>
          <Suspense><Menu /></Suspense>
          <div className="md:mt-auto"><TombolKeluar /></div>
        </Sidebar>
      </Suspense>
      <main className="min-w-0 flex-1 space-y-6 p-6 lg:p-8">{children}</main>
    </div>
  );
}
