// Logika murni (tanpa database) untuk halaman admin dan chatbot.
export type Fakta = {
  id: string; tugas: string; jenis: string; kelas: string; tenggat: Date;
  berhasil: Date | null; unggahGagal: number; ingatGagal: number; tugasLain: number;
};

// shortcut: batas pengamatan dataset dibuat tetap agar cocok dengan Power BI; ubah bila data MVP baru dipakai.
export const BATAS = new Date("2026-12-15T23:59:59+07:00");

export function status(f: Fakta) {
  if (f.berhasil) return f.berhasil <= f.tenggat ? "tepat" : "terlambat";
  return f.tenggat <= BATAS ? "belum" : "aktif";
}

export function hitung(a: Fakta[]) {
  const n = (s: string) => a.filter((f) => status(f) === s).length;
  return {
    total: a.length, tepat: n("tepat"), terlambat: n("terlambat"), belum: n("belum"), aktif: n("aktif"),
    unggahGagal: a.reduce((t, f) => t + f.unggahGagal, 0),
    ingatGagal: a.reduce((t, f) => t + f.ingatGagal, 0),
  };
}

export type Filter = { dari?: string; sampai?: string; tugas?: string };

export function saring(a: Fakta[], { dari, sampai, tugas }: Filter) {
  const tgl = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
  return a.filter((f) =>
    (!dari || tgl(f.tenggat) >= dari) && (!sampai || tgl(f.tenggat) <= sampai) &&
    (!tugas || f.tugas === tugas.toUpperCase()));
}

// Konteks untuk LLM: semua angka dihitung di sini supaya model tidak perlu menghitung sendiri.
export function ringkasData(a: Fakta[]) {
  const per = (kunci: (f: Fakta) => string) => {
    const grup = new Map<string, Fakta[]>();
    for (const f of a) {
      const k = kunci(f);
      if (!grup.has(k)) grup.set(k, []);
      grup.get(k)!.push(f);
    }
    return Object.fromEntries([...grup].sort().map(([k, v]) => [k, Object.values(hitung(v))]));
  };
  const bulan = (f: Fakta) => f.tenggat.toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" }).slice(0, 7);
  return {
    urutanAngka: Object.keys(hitung([])),
    keseluruhan: hitung(a),
    perJenis: per((f) => f.jenis),
    perKelas: per((f) => f.kelas),
    perBulanTenggat: per(bulan),
    perTahunDanJenis: per((f) => `${bulan(f).slice(0, 4)} ${f.jenis}`),
    perBulanDanJenis: per((f) => `${bulan(f)} ${f.jenis}`),
    perKelasDanJenis: per((f) => `${f.kelas} ${f.jenis}`),
    perTugas: per((f) => `${f.tugas} ${f.kelas} ${f.jenis} ${bulan(f)}`),
  };
}

export function waktuLokal(d: Date) {
  return d.toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });
}

// Persentase tepat waktu dari penugasan yang sudah jatuh tempo.
export function persenTepat(a: Fakta[]) {
  const jatuh = a.filter((f) => f.tenggat <= BATAS);
  return jatuh.length ? Math.round((jatuh.filter((f) => status(f) === "tepat").length / jatuh.length) * 1000) / 10 : 0;
}
