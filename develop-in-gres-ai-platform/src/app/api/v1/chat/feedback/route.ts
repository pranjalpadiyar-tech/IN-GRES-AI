import { eq } from "drizzle-orm";
import { db } from "@/db";
import { messages, conversations, chatbotFeedback } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";
import { feedbackSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const body = await req.json().catch(() => null);
  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input.", 422);

  const [message] = await db.select().from(messages).where(eq(messages.id, parsed.data.messageId)).limit(1);
  if (!message) return jsonError("Message not found.", 404);

  const [conversation] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.id, message.conversationId))
    .limit(1);
  if (!conversation || conversation.userId !== user.id) {
    return jsonError("You do not have access to this message.", 403);
  }

  const [created] = await db
    .insert(chatbotFeedback)
    .values({
      messageId: parsed.data.messageId,
      userId: user.id,
      rating: parsed.data.rating,
      comment: parsed.data.comment,
    })
    .returning();

  return jsonOk({ feedback: created }, 201);
}
