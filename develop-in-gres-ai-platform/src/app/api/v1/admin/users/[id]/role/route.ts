import { eq, count } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin, isErrorResult, jsonError, jsonOk } from "@/lib/api";
import { updateUserRoleSchema } from "@/lib/validation";
import { logAuditEvent } from "@/lib/auth/audit";
import { ASSIGNABLE_BY_ADMIN, ASSIGNABLE_BY_SUPER_ADMIN } from "@/lib/auth/rbac";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;
  const { id } = await params;

  const body = await req.json().catch(() => ({}));
  const parsed = updateUserRoleSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid role.", 422);

  const allowedRoles = admin.role === "super_admin" ? ASSIGNABLE_BY_SUPER_ADMIN : ASSIGNABLE_BY_ADMIN;
  if (!allowedRoles.includes(parsed.data.role)) {
    return jsonError("You are not authorized to assign this role.", 403);
  }

  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!target) return jsonError("User not found.", 404);

  if (target.role === "super_admin" && parsed.data.role !== "super_admin") {
    const [{ value: activeSuperAdmins }] = await db
      .select({ value: count() })
      .from(users)
      .where(eq(users.role, "super_admin"));
    if (activeSuperAdmins <= 1) {
      return jsonError("Cannot demote the last remaining super administrator.", 400);
    }
  }

  // Regular admins may never promote anyone to super_admin or demote one.
  if (admin.role !== "super_admin" && (target.role === "super_admin" || parsed.data.role === "super_admin")) {
    return jsonError("Only a super administrator can manage super administrator accounts.", 403);
  }

  const [updated] = await db
    .update(users)
    .set({ role: parsed.data.role, updatedAt: new Date() })
    .where(eq(users.id, id))
    .returning();

  await logAuditEvent({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "admin.user.role_change",
    targetType: "user",
    targetId: id,
    metadata: { newRole: parsed.data.role },
  });

  const { passwordHash: _passwordHash, ...safeUser } = updated;
  void _passwordHash;
  return jsonOk({ user: safeUser });
}
