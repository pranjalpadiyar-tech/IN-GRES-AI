import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const ACCESS_COOKIE = "ingres_access_token";

const PROTECTED_PREFIXES = ["/chat", "/settings", "/profile", "/documents", "/analytics", "/map", "/admin"];
const ADMIN_PREFIXES = ["/admin"];

function getSecret() {
  const secret = process.env.AUTH_JWT_SECRET || "ingres-ai-dev-secret-change-me-in-prod";
  return new TextEncoder().encode(secret);
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (!isProtected) return NextResponse.next();

  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  let payload: { sub?: string; role?: string } | null = null;

  if (token) {
    try {
      const { payload: verified } = await jwtVerify(token, getSecret());
      payload = verified as { sub?: string; role?: string };
    } catch {
      payload = null;
    }
  }

  if (!payload) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const isAdminRoute = ADMIN_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"));
  if (isAdminRoute && payload.role !== "admin" && payload.role !== "super_admin") {
    const deniedUrl = new URL("/", req.url);
    deniedUrl.searchParams.set("error", "access_denied");
    return NextResponse.redirect(deniedUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/chat/:path*", "/settings/:path*", "/profile/:path*", "/documents/:path*", "/analytics/:path*", "/map/:path*", "/admin/:path*"],
};
