import { eq, count } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin, isErrorResult, jsonError, jsonOk } from "@/lib/api";
import { updateUserStatusSchema } from "@/lib/validation";
import { logAuditEvent } from "@/lib/auth/audit";
import { revokeAllSessions } from "@/lib/auth/session";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;
  const { id } = await params;

  const body = await req.json().catch(() => ({}));
  const parsed = updateUserStatusSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid status.", 422);

  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!target) return jsonError("User not found.", 404);

  if (target.role === "super_admin" && parsed.data.status !== "active") {
    const [{ value: activeSuperAdmins }] = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, "super_admin"));
    if (activeSuperAdmins <= 1) {
      return jsonError("Cannot suspend or deactivate the last remaining super administrator.", 400);
    }
  }

  const [updated] = await db
    .update(users)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();

  if (parsed.data.status !== "active") {
    await revokeAllSessions(id);
  }

  await logAuditEvent({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "admin.user.status_change",
    targetType: "user",
    targetId: id,
    metadata: { newStatus: parsed.data.status },
  });

  const { passwordHash: _passwordHash, ...safeUser } = updated;
  void _passwordHash;
  return jsonOk({ user: safeUser });
}
