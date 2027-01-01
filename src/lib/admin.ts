import "server-only";

import { getDb } from "@/db";
import { kelas, pengingat, pengumpulan, penugasan, tugas } from "@/db/schema";
import type { Fakta } from "@/lib/ringkasan";

export async function ambilFakta(): Promise<Fakta[]> {
  const db = getDb();
  const [k, t, p, u, g] = await Promise.all([
    db.select().from(kelas), db.select().from(tugas), db.select().from(penugasan),
    db.select().from(pengumpulan), db.select().from(pengingat),
  ]);
  const namaKelas = new Map(k.map((x) => [x.idKelas, x.kelas]));
  const info = new Map(t.map((x) => [x.idTugas, x]));
  const fakta = new Map<string, Fakta>(p.filter((x) => /^[AP]/.test(x.idPenugasan)).map((x) => { // hanya dataset simulasi, bukan tugas uji MVP
    const i = info.get(x.idTugas)!;
    return [x.idPenugasan, {
      id: x.idPenugasan, tugas: x.idTugas, jenis: i.jenis, kelas: namaKelas.get(i.idKelas) ?? i.idKelas,
      tenggat: i.tenggat, berhasil: null, unggahGagal: 0, ingatGagal: 0, tugasLain: x.tugasLain ?? -1,
    }];
  }));
  for (const x of u) {
    const f = fakta.get(x.idPenugasan);
    if (!f) continue;
    if (x.hasil === "Gagal") f.unggahGagal++;
    else if (!f.berhasil || x.waktuUnggah < f.berhasil) f.berhasil = x.waktuUnggah;
  }
  for (const x of g) {
    const f = fakta.get(x.idPenugasan);
    if (f && x.hasil === "Gagal") f.ingatGagal++;
  }
  return [...fakta.values()];
}
