import { NextResponse, type NextRequest } from "next/server";

import { NAMA_COOKIE_SESI } from "@/lib/konstanta-sesi";

/**
 * Pemeriksaan optimistis (hanya keberadaan cookie) sebelum halaman dirender.
 * Verifikasi tanda tangan, masa berlaku, peran, dan keberadaan pengguna di
 * database tetap dilakukan di server (DAL `src/lib/auth.ts`).
 *
 * Halaman "/" (landing page) bersifat publik dan tidak dialihkan di sini.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const punyaCookieSesi = Boolean(
    request.cookies.get(NAMA_COOKIE_SESI)?.value,
  );

  const areaTerlindungi =
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/dosen" ||
    pathname.startsWith("/dosen/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/");

  if (areaTerlindungi && !punyaCookieSesi) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard", "/dashboard/:path*", "/dosen", "/dosen/:path*", "/admin", "/admin/:path*"],
};
