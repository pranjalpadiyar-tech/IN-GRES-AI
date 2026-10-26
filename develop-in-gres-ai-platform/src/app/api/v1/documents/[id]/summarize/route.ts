import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { documents, documentChunks } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";
import { generateAnswer } from "@/lib/ai/rag";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);
  const { id } = await params;

  const [doc] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  if (!doc) return jsonError("Document not found.", 404);
  if (doc.ownerId !== user.id) return jsonError("You do not have access to this document.", 403);
  if (doc.status !== "indexed") return jsonError("This document has not finished processing yet.", 409);

  const body = await req.json().catch(() => ({}));
  const question: string | undefined = body?.question;

  if (!question) {
    return jsonOk({ summary: doc.summary ?? "No summary available." });
  }

  const chunks = await db
    .select()
    .from(documentChunks)
    .where(eq(documentChunks.documentId, id))
    .orderBy(asc(documentChunks.pageNumber));

  const relevant = chunks
    .filter((c) => question.toLowerCase().split(/\W+/).some((w) => w.length > 3 && c.content.toLowerCase().includes(w)))
    .slice(0, 3);

  const contextText = (relevant.length ? relevant : chunks.slice(0, 2))
    .map((c) => `Page ${c.pageNumber}: ${c.content}`)
    .join("\n\n");

  let answer = "";
  const generator = generateAnswer({
    userId: user.id,
    query: `${question}\n\nDocument context:\n${contextText}`,
    history: [],
    language: user.language,
  });
  while (true) {
    const { value, done } = await generator.next();
    if (done) break;
    answer += value;
  }

  return jsonOk({
    answer: answer.trim(),
    citations: (relevant.length ? relevant : chunks.slice(0, 2)).map((c) => ({
      title: doc.title,
      sourceOrg: doc.sourceOrg,
      page: c.pageNumber,
    })),
  });
}
