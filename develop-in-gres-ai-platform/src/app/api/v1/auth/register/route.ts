import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, systemSettings } from "@/db/schema";
import { registerSchema } from "@/lib/validation";
import { hashPassword, normalizeEmail } from "@/lib/auth/password";
import { createUserSession } from "@/lib/auth/session";
import { rateLimit, clientKeyFromRequest } from "@/lib/auth/rateLimit";
import { logAuditEvent } from "@/lib/auth/audit";
import { jsonError, jsonOk } from "@/lib/api";

export async function POST(req: Request) {
  const limit = rateLimit(clientKeyFromRequest(req, "register"), 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError("Too many registration attempts. Please try again later.", 429);
  }

  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
  }

  const [settings] = await db.select().from(systemSettings).limit(1);
  if (settings && settings.allowRegistration === false) {
    return jsonError("New registrations are currently disabled by the administrator.", 403);
  }

  const { name, email, password, language, institution } = parsed.data;
  const normalizedEmail = normalizeEmail(email);

  const [existing] = await db.select().from(users).where(eq(users.normalizedEmail, normalizedEmail)).limit(1);
  if (existing) {
    // Avoid account enumeration in the message while still preventing duplicates.
    return jsonError("Unable to create an account with the provided details.", 409);
  }

  const passwordHash = await hashPassword(password);

  // SECURITY: public registration always receives the standard "user" role.
  const [created] = await db
    .insert(users)
    .values({
      name,
      email,
      normalizedEmail,
      passwordHash,
      role: "user",
      status: "active",
      language: language || "en",
      institution: institution || null,
      emailVerified: false,
    })
    .returning();

  await createUserSession(created, {
    userAgent: req.headers.get("user-agent"),
    ip: req.headers.get("x-forwarded-for"),
  });

  await logAuditEvent({
    actorId: created.id,
    actorEmail: created.email,
    action: "user.register",
    targetType: "user",
    targetId: created.id,
  });

  return jsonOk({
    user: {
      id: created.id,
      name: created.name,
      email: created.email,
      role: created.role,
      language: created.language,
    },
  }, 201);
}

export function GET() {
  return NextResponse.json({ error: "Method not allowed" }, { status: 405 });
}
