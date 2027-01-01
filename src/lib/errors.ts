/**
 * Ubah error menjadi pesan singkat yang aman ditampilkan di UI:
 * tidak pernah membocorkan connection string / kredensial.
 */
export function pesanErrorAman(
  error: unknown,
  cadangan = "Terjadi kesalahan.",
): string {
  let pesan = cadangan;

  if (error instanceof Error && error.message) {
    const cause = (error as { cause?: unknown }).cause;
    const pesanCause =
      cause instanceof Error
        ? cause.message
        : typeof cause === "string"
          ? cause
          : "";

    // Error Drizzle berbentuk "Failed query: <SQL>"; pesan penyebab asli ada di `cause`.
    if (pesanCause && (pesan.startsWith("Failed query") || !pesan.includes(pesanCause))) {
      pesan = pesanCause;
    }
  } else if (typeof error === "string" && error.trim()) {
    pesan = error;
  }

  return pesan
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "postgresql://[disembunyikan]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
}
