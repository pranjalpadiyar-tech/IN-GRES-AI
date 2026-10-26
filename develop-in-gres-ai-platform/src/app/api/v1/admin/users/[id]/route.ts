import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, conversations, documents } from "@/db/schema";
import { count } from "drizzle-orm";
import { requireAdmin, isErrorResult, jsonError, jsonOk } from "@/lib/api";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;
  const { id } = await params;

  const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!user) return jsonError("User not found.", 404);

  const [[{ value: conversationCount }], [{ value: documentCount }]] = await Promise.all([
    db.select({ value: count() }).from(conversations).where(eq(conversations.userId, id)),
    db.select({ value: count() }).from(documents).where(eq(documents.ownerId, id)),
  ]);

  const { passwordHash: _passwordHash, ...safeUser } = user;
  void _passwordHash;

  return jsonOk({
    user: safeUser,
    metadata: { conversationCount, documentCount },
  });
}
