import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, oauthAccounts } from "@/db/schema";
import {
  googleOAuthConfigured,
  exchangeCodeForTokens,
  verifyGoogleIdToken,
} from "@/lib/auth/google";
import { normalizeEmail } from "@/lib/auth/password";
import { createUserSession } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/auth/audit";

function errorRedirect(req: Request, message: string) {
  const url = new URL("/login", req.url);
  url.searchParams.set("error", message);
  return NextResponse.redirect(url);
}

export async function GET(req: Request) {
  if (!googleOAuthConfigured()) {
    return errorRedirect(req, "Google sign-in is not configured.");
  }

  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get("ingres_oauth_state")?.value;
  const redirectTo = cookieStore.get("ingres_oauth_redirect")?.value || "/chat";

  cookieStore.set("ingres_oauth_state", "", { path: "/", maxAge: 0 });
  cookieStore.set("ingres_oauth_nonce", "", { path: "/", maxAge: 0 });
  cookieStore.set("ingres_oauth_redirect", "", { path: "/", maxAge: 0 });

  if (!code || !state || !expectedState || state !== expectedState) {
    return errorRedirect(req, "Invalid or expired Google sign-in request. Please try again.");
  }

  try {
    const tokens = await exchangeCodeForTokens(code);
    const identity = await verifyGoogleIdToken(tokens.id_token);

    if (!identity.email_verified) {
      return errorRedirect(req, "Your Google email is not verified.");
    }

    const normalizedEmail = normalizeEmail(identity.email);

    // Try linking by existing OAuth account first.
    const [existingOAuth] = await db
      .select()
      .from(oauthAccounts)
      .where(eq(oauthAccounts.providerAccountId, identity.sub))
      .limit(1);

    let userId: string;

    if (existingOAuth) {
      userId = existingOAuth.userId;
    } else {
      // Link to an existing verified account by email, or create a new one.
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.normalizedEmail, normalizedEmail))
        .limit(1);

      if (existingUser) {
        userId = existingUser.id;
      } else {
        // New Google sign-ins always receive the standard "user" role —
        // never elevated permissions based on email domain or address.
        const [created] = await db
          .insert(users)
          .values({
            name: identity.name || identity.email.split("@")[0],
            email: identity.email,
            normalizedEmail,
            passwordHash: null,
            role: "user",
            status: "active",
            emailVerified: true,
          })
          .returning();
        userId = created.id;
      }

      await db.insert(oauthAccounts).values({
        userId,
        provider: "google",
        providerAccountId: identity.sub,
        email: identity.email,
      });
    }

    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) return errorRedirect(req, "Unable to complete sign-in.");

    if (user.status !== "active") {
      return errorRedirect(req, "This account is not active. Contact an administrator.");
    }

    await createUserSession(user, {
      userAgent: req.headers.get("user-agent"),
      ip: req.headers.get("x-forwarded-for"),
    });
    await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
    await logAuditEvent({ actorId: user.id, actorEmail: user.email, action: "user.login_google" });

    return NextResponse.redirect(new URL(redirectTo, req.url));
  } catch (err) {
    console.error("Google OAuth callback failed", err);
    return errorRedirect(req, "Google sign-in failed. Please try again.");
  }
}
