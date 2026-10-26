import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { loginSchema } from "@/lib/validation";
import { verifyPassword, normalizeEmail } from "@/lib/auth/password";
import { createUserSession } from "@/lib/auth/session";
import { rateLimit, clientKeyFromRequest } from "@/lib/auth/rateLimit";
import { logAuditEvent } from "@/lib/auth/audit";
import { jsonError, jsonOk } from "@/lib/api";

const GENERIC_ERROR = "Invalid email or password.";

export async function POST(req: Request) {
  const limit = rateLimit(clientKeyFromRequest(req, "login"), 8, 5 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError("Too many login attempts. Please wait a few minutes and try again.", 429);
  }

  const body = await req.json().catch(() => null);
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
  }

  const { email, password, rememberMe } = parsed.data;
  const normalizedEmail = normalizeEmail(email);

  const [user] = await db.select().from(users).where(eq(users.normalizedEmail, normalizedEmail)).limit(1);

  // Constant-shape response to prevent account enumeration: always run a
  // verification against a dummy hash if the user does not exist.
  const dummyHash =
    "scrypt$16384$8$1$00000000000000000000000000000000$0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000";
  const isValid = await verifyPassword(password, user?.passwordHash ?? dummyHash);

  if (!user || !isValid || !user.passwordHash) {
    return jsonError(GENERIC_ERROR, 401);
  }

  if (user.status === "suspended") {
    return jsonError("This account has been suspended. Contact an administrator.", 403);
  }
  if (user.status === "deactivated") {
    return jsonError("This account has been deactivated.", 403);
  }

  await createUserSession(user, {
    userAgent: req.headers.get("user-agent"),
    ip: req.headers.get("x-forwarded-for"),
    rememberMe,
  });

  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await logAuditEvent({ actorId: user.id, actorEmail: user.email, action: "user.login" });

  return jsonOk({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      language: user.language,
      theme: user.theme,
    },
  });
}
