/**
 * Pecah isi file SQL menjadi pernyataan terpisah pada tanda `;` di level teratas.
 * Mendukung komentar `--`, komentar blok, string kutip tunggal, identifier kutip
 * ganda, dan dollar-quoting. Dipakai oleh runner migrasi karena driver Neon HTTP
 * tidak menerima banyak perintah dalam satu prepared statement.
 */
export function pecahPernyataanSql(isi: string): string[] {
  const hasil: string[] = [];
  let mulai = 0;
  let adaKode = false;
  let i = 0;
  const n = isi.length;

  while (i < n) {
    const ch = isi[i];
    const next = isi[i + 1];

    // Komentar baris: -- ... sampai akhir baris
    if (ch === "-" && next === "-") {
      const akhir = isi.indexOf("\n", i + 2);
      i = akhir === -1 ? n : akhir + 1;
      continue;
    }

    // Komentar blok: /* ... */
    if (ch === "/" && next === "*") {
      const akhir = isi.indexOf("*/", i + 2);
      i = akhir === -1 ? n : akhir + 2;
      continue;
    }

    // String kutip tunggal: '...' (escape '' di dalamnya)
    if (ch === "'") {
      adaKode = true;
      i++;
      while (i < n) {
        if (isi[i] === "'" && isi[i + 1] === "'") {
          i += 2;
          continue;
        }
        if (isi[i] === "'") {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    // Identifier kutip ganda: "..." (escape "" di dalamnya)
    if (ch === '"') {
      adaKode = true;
      i++;
      while (i < n) {
        if (isi[i] === '"' && isi[i + 1] === '"') {
          i += 2;
          continue;
        }
        if (isi[i] === '"') {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    // Dollar-quoting: $$...$$ atau $tag$...$tag$
    if (ch === "$") {
      const cocok = /^\$[A-Za-z_0-9]*\$/.exec(isi.slice(i));
      if (cocok) {
        adaKode = true;
        const tag = cocok[0];
        const akhir = isi.indexOf(tag, i + tag.length);
        i = akhir === -1 ? n : akhir + tag.length;
        continue;
      }
    }

    if (ch === ";") {
      if (adaKode) {
        hasil.push(isi.slice(mulai, i).trim());
      }
      mulai = i + 1;
      adaKode = false;
      i++;
      continue;
    }

    if (!/\s/.test(ch)) {
      adaKode = true;
    }
    i++;
  }

  if (adaKode) {
    hasil.push(isi.slice(mulai).trim());
  }

  return hasil;
}
