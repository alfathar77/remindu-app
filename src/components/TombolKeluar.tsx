"use client";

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
      className="shrink-0 rounded-kontrol border border-white/60 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-70"
    >
      {pending ? "Keluar…" : "Keluar"}
    </button>
  );
}
