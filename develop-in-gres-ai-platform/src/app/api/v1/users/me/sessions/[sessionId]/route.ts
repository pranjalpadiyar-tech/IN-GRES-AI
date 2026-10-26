import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { refreshSessions } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";

export async function DELETE(_req: Request, { params }: { params: Promise<{ sessionId: string }> }) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);
  const { sessionId } = await params;

  const [session] = await db
    .select()
    .from(refreshSessions)
    .where(and(eq(refreshSessions.id, sessionId), eq(refreshSessions.userId, user.id)))
    .limit(1);

  if (!session) return jsonError("Session not found.", 404);

  await db.update(refreshSessions).set({ revokedAt: new Date() }).where(eq(refreshSessions.id, sessionId));
  return jsonOk({ success: true });
}
