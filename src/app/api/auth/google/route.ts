import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export function GET(req: NextRequest) {
  const state = randomBytes(16).toString("hex");
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: `${req.nextUrl.origin}/api/auth/google/callback`,
    response_type: "code", scope: "openid email", state, prompt: "select_account",
  }).toString();
  const res = NextResponse.redirect(url);
  res.cookies.set("oauth_state", state, { httpOnly: true, sameSite: "lax", secure: req.nextUrl.protocol === "https:", maxAge: 600, path: "/" });
  return res;
}
