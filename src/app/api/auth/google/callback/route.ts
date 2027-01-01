import { NextResponse, type NextRequest } from "next/server";
import { getNow } from "@/lib/waktu";
import { NAMA_COOKIE_SESI } from "@/lib/konstanta-sesi";
import { buatTokenSesi, opsiCookieSesi } from "@/lib/sesi";

// Penguji (dosen) selalu diizinkan; anggota tim ditambah lewat ADMIN_GOOGLE_EMAILS.
const EMAIL_DOSEN = "zakiul.jailani@bakrie.ac.id";

export async function GET(req: NextRequest) {
  const tolak = (alasan: string) => NextResponse.redirect(new URL(`/login?google=${alasan}`, req.url));
  const p = req.nextUrl.searchParams;
  const state = req.cookies.get("oauth_state")?.value;
  const code = p.get("code");
  if (!code || !state || p.get("state") !== state) return tolak("gagal");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code, grant_type: "authorization_code",
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: `${req.nextUrl.origin}/api/auth/google/callback`,
    }),
  });
  if (!res.ok) return tolak("gagal");
  // id_token diterima langsung dari Google lewat TLS, jadi cukup dibaca isinya.
  const { id_token } = await res.json();
  const klaim = JSON.parse(Buffer.from(String(id_token).split(".")[1] ?? "", "base64url").toString() || "{}");
  const email = String(klaim.email ?? "").toLowerCase();
  const izin = [EMAIL_DOSEN, ...(process.env.ADMIN_GOOGLE_EMAILS ?? "").toLowerCase().split(",").map((e) => e.trim())];
  if (klaim.aud !== process.env.GOOGLE_CLIENT_ID || klaim.email_verified !== true || !izin.includes(email)) return tolak("ditolak");

  const masuk = NextResponse.redirect(new URL("/admin", req.url));
  masuk.cookies.set(NAMA_COOKIE_SESI, buatTokenSesi("admin", getNow(), "admin"), opsiCookieSesi());
  masuk.cookies.delete("oauth_state");
  return masuk;
}
