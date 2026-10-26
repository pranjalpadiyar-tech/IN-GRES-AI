import { clearSessionCookies, revokeAllSessions, getCurrentUser } from "@/lib/auth/session";
import { jsonError, jsonOk } from "@/lib/api";
import { logAuditEvent } from "@/lib/auth/audit";

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return jsonError("Not authenticated.", 401);
  await revokeAllSessions(user.id);
  await clearSessionCookies();
  await logAuditEvent({ actorId: user.id, actorEmail: user.email, action: "user.logout_all" });
  return jsonOk({ success: true });
}
