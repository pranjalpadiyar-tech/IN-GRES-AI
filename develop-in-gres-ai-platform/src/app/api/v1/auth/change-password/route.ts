import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { changePasswordSchema } from "@/lib/validation";
import { getCurrentUser, revokeAllSessions } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { logAuditEvent } from "@/lib/auth/audit";
import { jsonError, jsonOk } from "@/lib/api";

export async function POST(req: Request) {
  const sessionUser = await getCurrentUser();
  if (!sessionUser) return jsonError("Not authenticated.", 401);

  const body = await req.json().catch(() => null);
  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
  }

  const [user] = await db.select().from(users).where(eq(users.id, sessionUser.id)).limit(1);
  if (!user || !user.passwordHash) {
    return jsonError("This account does not use password authentication.", 400);
  }

  const valid = await verifyPassword(parsed.data.currentPassword, user.passwordHash);
  if (!valid) {
    return jsonError("Current password is incorrect.", 401);
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, user.id));
  await revokeAllSessions(user.id);

  await logAuditEvent({ actorId: user.id, actorEmail: user.email, action: "user.change_password" });

  return jsonOk({ message: "Password updated. Please sign in again on other devices." });
}
