import { and, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { refreshSessions } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";

export async function GET() {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const sessions = await db
    .select({
      id: refreshSessions.id,
      userAgent: refreshSessions.userAgent,
      ip: refreshSessions.ip,
      createdAt: refreshSessions.createdAt,
      expiresAt: refreshSessions.expiresAt,
      revokedAt: refreshSessions.revokedAt,
    })
    .from(refreshSessions)
    .where(and(eq(refreshSessions.userId, user.id), isNull(refreshSessions.revokedAt)))
    .orderBy(desc(refreshSessions.createdAt));

  return jsonOk({ sessions });
}
