import { cookies } from "next/headers";
import { REFRESH_COOKIE, clearSessionCookies, revokeRefreshToken } from "@/lib/auth/session";
import { jsonOk } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth/session";
import { logAuditEvent } from "@/lib/auth/audit";

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  const user = await getCurrentUser();
  if (refreshToken) {
    await revokeRefreshToken(refreshToken);
  }
  await clearSessionCookies();
  if (user) {
    await logAuditEvent({ actorId: user.id, actorEmail: user.email, action: "user.logout" });
  }
  return jsonOk({ success: true });
}
