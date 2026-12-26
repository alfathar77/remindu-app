"use client";

import { useActionState, useState } from "react";

import { masuk } from "./actions";
import { STATUS_LOGIN_AWAL } from "./status";

const KELAS_INPUT =
  "mt-1.5 block w-full rounded-kontrol border border-garis bg-white px-3 py-2.5 text-base text-tinta placeholder:text-tinta-lembut/70 focus:border-bakrie-primer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:bg-bakrie-panel";

export function FormLogin() {
  const [status, formAction, sedangProses] = useActionState(
    masuk,
    STATUS_LOGIN_AWAL,
  );
  const [email, setEmail] = useState("");
  const [tampilSandi, setTampilSandi] = useState(false);
  const adaError = Boolean(status.pesanError);

  return (
    <form
      action={formAction}
      className="mt-6 space-y-5"
      aria-label="Form masuk"
    >
      {status.pesanError ? (
        <div
          id="login-error"
          role="alert"
          className="rounded-kartu border border-bakrie-primer/40 border-l-4 border-l-bakrie-primer bg-white px-4 py-3 text-sm font-semibold leading-relaxed text-bakrie-maroon shadow-kartu"
        >
          {status.pesanError}
        </div>
      ) : null}

      <div>
        <label htmlFor="email" className="block text-sm font-bold text-tinta">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={254}
          placeholder="mhs001@remindu.test"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={sedangProses}
          aria-invalid={adaError || undefined}
          aria-describedby={adaError ? "login-error" : undefined}
          className={KELAS_INPUT}
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="sandi" className="block text-sm font-bold text-tinta">
            Kata sandi
          </label>
          <button
            type="button"
            onClick={() => setTampilSandi((sebelumnya) => !sebelumnya)}
            aria-pressed={tampilSandi}
            aria-controls="sandi"
            disabled={sedangProses}
            className="rounded-kontrol px-1.5 py-0.5 text-xs font-bold text-bakrie-primer transition-colors hover:bg-bakrie-primer/10 hover:text-bakrie-primer-gelap disabled:cursor-not-allowed disabled:opacity-60"
          >
            {tampilSandi ? "Sembunyikan" : "Tampilkan"}
          </button>
        </div>
        <input
          id="sandi"
          name="sandi"
          type={tampilSandi ? "text" : "password"}
          required
          autoComplete="current-password"
          maxLength={200}
          placeholder="Masukkan kata sandi"
          disabled={sedangProses}
          aria-invalid={adaError || undefined}
          aria-describedby={adaError ? "login-error" : undefined}
          className={KELAS_INPUT}
        />
      </div>

      <button
        type="submit"
        disabled={sedangProses}
        className="flex w-full items-center justify-center gap-2 rounded-kontrol bg-bakrie-primer px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-bakrie-primer-gelap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bakrie-primer disabled:cursor-not-allowed disabled:opacity-70"
      >
        {sedangProses ? "Memproses…" : "Masuk"}
      </button>
    </form>
  );
}
