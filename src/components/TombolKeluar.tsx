"use client";

import { LogOut } from "lucide-react";
import { useFormStatus } from "react-dom";

import { keluar } from "@/app/login/actions";

export function TombolKeluar() {
  return (
    <form action={keluar}>
      <TombolKeluarIsi />
    </form>
  );
}

function TombolKeluarIsi() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border border-bakrie-primer bg-white px-4 py-2 text-sm font-bold text-bakrie-primer shadow-sm hover:brightness-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:opacity-70"
    >
      <LogOut size={16} aria-hidden />
      {pending ? "Logout…" : "Logout"}
    </button>
  );
}