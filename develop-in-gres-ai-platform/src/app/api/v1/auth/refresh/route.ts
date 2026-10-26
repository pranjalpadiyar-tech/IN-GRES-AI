import { cookies } from "next/headers";
import { REFRESH_COOKIE, rotateRefreshToken } from "@/lib/auth/session";
import { jsonError, jsonOk } from "@/lib/api";

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    return jsonError("No active session to refresh.", 401);
  }
  const result = await rotateRefreshToken(refreshToken);
  if (!result) {
    return jsonError("Session expired. Please sign in again.", 401);
  }
  return jsonOk({ success: true });
}
