import { cookies } from "next/headers";
import { eq, and, isNull, gt } from "drizzle-orm";
import { db } from "@/db";
import { refreshSessions, users } from "@/db/schema";
import {
  signAccessToken,
  verifyAccessToken,
  generateOpaqueToken,
  hashOpaqueToken,
  ACCESS_TOKEN_MAX_AGE,
  REFRESH_TOKEN_MAX_AGE,
} from "./tokens";

export const ACCESS_COOKIE = "ingres_access_token";
export const REFRESH_COOKIE = "ingres_refresh_token";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "user" | "researcher" | "admin" | "super_admin";
  status: "active" | "suspended" | "deactivated";
  language: string;
  theme: string;
  emailVerified: boolean;
};

export async function createUserSession(
  user: { id: string; email: string; role: string; status: string },
  meta: { userAgent?: string | null; ip?: string | null; rememberMe?: boolean }
) {
  const accessToken = await signAccessToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    status: user.status,
  });

  const refreshToken = generateOpaqueToken();
  const expiresAt = new Date(
    Date.now() + (meta.rememberMe === false ? 1 : 1) * REFRESH_TOKEN_MAX_AGE * 1000
  );

  await db.insert(refreshSessions).values({
    userId: user.id,
    tokenHash: hashOpaqueToken(refreshToken),
    userAgent: meta.userAgent ?? null,
    ip: meta.ip ?? null,
    expiresAt,
  });

  const cookieStore = await cookies();
  cookieStore.set(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: ACCESS_TOKEN_MAX_AGE,
  });
  cookieStore.set(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: meta.rememberMe === false ? 60 * 60 * 24 : REFRESH_TOKEN_MAX_AGE,
  });

  return { accessToken, refreshToken };
}

export async function clearSessionCookies() {
  const cookieStore = await cookies();
  cookieStore.set(ACCESS_COOKIE, "", { path: "/", maxAge: 0 });
  cookieStore.set(REFRESH_COOKIE, "", { path: "/", maxAge: 0 });
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  if (!accessToken) return null;
  const payload = await verifyAccessToken(accessToken);
  if (!payload) return null;

  const [user] = await db.select().from(users).where(eq(users.id, payload.sub)).limit(1);
  if (!user) return null;
  if (user.status !== "active") return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
    language: user.language,
    theme: user.theme,
    emailVerified: user.emailVerified,
  };
}

export async function rotateRefreshToken(oldToken: string) {
  const tokenHash = hashOpaqueToken(oldToken);
  const now = new Date();
  const [session] = await db
    .select()
    .from(refreshSessions)
    .where(
      and(
        eq(refreshSessions.tokenHash, tokenHash),
        isNull(refreshSessions.revokedAt),
        gt(refreshSessions.expiresAt, now)
      )
    )
    .limit(1);

  if (!session) return null;

  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user || user.status !== "active") return null;

  // revoke old, issue new (rotation)
  await db
    .update(refreshSessions)
    .set({ revokedAt: now })
    .where(eq(refreshSessions.id, session.id));

  return createUserSession(user, { userAgent: session.userAgent, ip: session.ip });
}

export async function revokeRefreshToken(token: string) {
  const tokenHash = hashOpaqueToken(token);
  await db
    .update(refreshSessions)
    .set({ revokedAt: new Date() })
    .where(eq(refreshSessions.tokenHash, tokenHash));
}

export async function revokeAllSessions(userId: string) {
  await db
    .update(refreshSessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(refreshSessions.userId, userId), isNull(refreshSessions.revokedAt)));
}
