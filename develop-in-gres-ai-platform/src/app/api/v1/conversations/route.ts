import { and, desc, eq, ilike } from "drizzle-orm";
import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";
import { createConversationSchema } from "@/lib/validation";

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const url = new URL(req.url);
  const search = url.searchParams.get("search")?.trim();

  const rows = await db
    .select()
    .from(conversations)
    .where(
      search
        ? and(eq(conversations.userId, user.id), ilike(conversations.title, `%${search}%`))
        : eq(conversations.userId, user.id)
    )
    .orderBy(desc(conversations.updatedAt));

  return jsonOk({ conversations: rows });
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const body = await req.json().catch(() => ({}));
  const parsed = createConversationSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input.", 422);

  const [created] = await db
    .insert(conversations)
    .values({
      userId: user.id,
      title: parsed.data.title || "New conversation",
      language: parsed.data.language || user.language,
    })
    .returning();

  return jsonOk({ conversation: created }, 201);
}

// Re-exported for convenience in other modules
export async function getConversationMessages(conversationId: string) {
  return db.select().from(messages).where(eq(messages.conversationId, conversationId));
}
