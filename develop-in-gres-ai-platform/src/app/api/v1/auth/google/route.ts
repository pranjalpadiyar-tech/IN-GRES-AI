import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { googleOAuthConfigured, buildGoogleAuthUrl, generateState } from "@/lib/auth/google";
import { jsonError } from "@/lib/api";

export async function GET(req: Request) {
  if (!googleOAuthConfigured()) {
    return jsonError(
      "Google sign-in is not configured on this server. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI to enable it.",
      503
    );
  }

  const state = generateState();
  const nonce = generateState();
  const url = new URL(req.url);
  const redirectTo = url.searchParams.get("redirect") || "/chat";

  const cookieStore = await cookies();
  cookieStore.set("ingres_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  cookieStore.set("ingres_oauth_nonce", nonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
  cookieStore.set("ingres_oauth_redirect", redirectTo, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  return NextResponse.redirect(buildGoogleAuthUrl(state, nonce));
}
