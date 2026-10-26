import { eq, and, isNull, gt } from "drizzle-orm";
import { db } from "@/db";
import { passwordResetTokens, users } from "@/db/schema";
import { resetPasswordSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/auth/password";
import { hashOpaqueToken } from "@/lib/auth/tokens";
import { revokeAllSessions } from "@/lib/auth/session";
import { rateLimit, clientKeyFromRequest } from "@/lib/auth/rateLimit";
import { logAuditEvent } from "@/lib/auth/audit";
import { jsonError, jsonOk } from "@/lib/api";

export async function POST(req: Request) {
  const limit = rateLimit(clientKeyFromRequest(req, "reset-password"), 8, 10 * 60 * 1000);
  if (!limit.allowed) {
    return jsonError("Too many attempts. Please try again later.", 429);
  }

  const body = await req.json().catch(() => null);
  const parsed = resetPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
  }

  const tokenHash = hashOpaqueToken(parsed.data.token);
  const now = new Date();

  const [record] = await db
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, tokenHash),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, now)
      )
    )
    .limit(1);

  if (!record) {
    return jsonError("This password reset link is invalid or has expired.", 400);
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, record.userId));
  await db.update(passwordResetTokens).set({ usedAt: now }).where(eq(passwordResetTokens.id, record.id));

  // Invalidate all existing sessions after a password reset.
  await revokeAllSessions(record.userId);

  await logAuditEvent({ actorId: record.userId, action: "user.password_reset" });

  return jsonOk({ message: "Your password has been reset. Please sign in with your new password." });
}
