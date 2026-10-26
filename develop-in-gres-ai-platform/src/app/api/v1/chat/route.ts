import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { conversations, messages } from "@/db/schema";
import type { Citation } from "@/db/schema";
import { requireUser, jsonError } from "@/lib/api";
import { chatRequestSchema } from "@/lib/validation";
import { generateAnswer, generateConversationTitle } from "@/lib/ai/rag";
import type { ChatTurn } from "@/lib/ai/provider";

export const maxDuration = 60;

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const body = await req.json().catch(() => null);
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);
  }

  const { message, language } = parsed.data;
  let conversationId = parsed.data.conversationId;

  if (conversationId) {
    const [owned] = await db
      .select()
      .from(conversations)
      .where(and(eq(conversations.id, conversationId), eq(conversations.userId, user.id)))
      .limit(1);
    if (!owned) return jsonError("Conversation not found.", 404);
  } else {
    const [created] = await db
      .insert(conversations)
      .values({
        userId: user.id,
        title: generateConversationTitle(message),
        language: language || user.language,
      })
      .returning();
    conversationId = created.id;
  }

  const priorMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, conversationId))
    .orderBy(asc(messages.createdAt));

  const isFirstMessage = priorMessages.length === 0;

  const [userMessage] = await db
    .insert(messages)
    .values({ conversationId, role: "user", content: message })
    .returning();

  if (isFirstMessage) {
    await db
      .update(conversations)
      .set({ title: generateConversationTitle(message), updatedAt: new Date() })
      .where(eq(conversations.id, conversationId));
  } else {
    await db.update(conversations).set({ updatedAt: new Date() }).where(eq(conversations.id, conversationId));
  }

  const history: ChatTurn[] = priorMessages
    .filter((m) => m.role !== "system")
    .slice(-10)
    .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

  const encoder = new TextEncoder();
  const convId = conversationId;

  const stream = new ReadableStream({
    async start(controller) {
      let full = "";
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      send("start", { conversationId: convId, userMessageId: userMessage.id });

      try {
        const generator = generateAnswer({
          userId: user.id,
          query: message,
          history,
          language: language || user.language,
        });

        let result: { citations: Citation[]; followUps: string[] } = { citations: [], followUps: [] };
        while (true) {
          const { value, done } = await generator.next();
          if (done) {
            result = value;
            break;
          }
          full += value;
          send("token", { delta: value });
        }

        const [assistantMessage] = await db
          .insert(messages)
          .values({
            conversationId: convId,
            role: "assistant",
            content: full.trim(),
            citations: result.citations,
            followUps: result.followUps,
          })
          .returning();

        send("done", {
          messageId: assistantMessage.id,
          citations: result.citations,
          followUps: result.followUps,
        });
      } catch (err) {
        console.error("Chat generation failed", err);
        send("error", { message: "The assistant encountered an error generating a response." });
      } finally {
        controller.close();
      }
    },
    cancel() {
      // Client disconnected / stopped generation; nothing further to clean up
      // since we only persist once generation completes server-side per chunk flush.
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
