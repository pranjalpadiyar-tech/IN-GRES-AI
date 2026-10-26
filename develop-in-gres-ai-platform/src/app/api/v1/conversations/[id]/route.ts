import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";
import { updateConversationSchema } from "@/lib/validation";

async function getOwnedConversation(id: string, userId: string) {
  const [conversation] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
    .limit(1);
  return conversation;
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);
  const { id } = await params;

  const conversation = await getOwnedConversation(id, user.id);
  if (!conversation) return jsonError("Conversation not found.", 404);

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  return jsonOk({ conversation, messages: msgs });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);
  const { id } = await params;

  const conversation = await getOwnedConversation(id, user.id);
  if (!conversation) return jsonError("Conversation not found.", 404);

  const body = await req.json().catch(() => ({}));
  const parsed = updateConversationSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input.", 422);

  const [updated] = await db
    .update(conversations)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(conversations.id, id))
    .returning();

  return jsonOk({ conversation: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);
  const { id } = await params;

  const conversation = await getOwnedConversation(id, user.id);
  if (!conversation) return jsonError("Conversation not found.", 404);

  await db.delete(conversations).where(eq(conversations.id, id));
  return jsonOk({ success: true });
}
