import { db } from "@/db";
import { documents, documentChunks, documentProcessingJobs } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";
import { logAuditEvent } from "@/lib/auth/audit";
import { eq } from "drizzle-orm";

const MAX_SIZE_BYTES = 15 * 1024 * 1024; // 15MB upload limit

function chunkText(text: string, maxLen = 1200): string[] {
  const chunks: string[] = [];
  let current = "";
  for (const paragraph of text.split(/\n{2,}/)) {
    if ((current + paragraph).length > maxLen) {
      if (current.trim()) chunks.push(current.trim());
      current = paragraph;
    } else {
      current += "\n\n" + paragraph;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks.length ? chunks : [text.slice(0, maxLen)];
}

export async function POST(req: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const formData = await req.formData().catch(() => null);
  if (!formData) return jsonError("Expected multipart/form-data upload.", 422);

  const file = formData.get("file");
  const sourceOrg = (formData.get("sourceOrg") as string) || "User upload";
  const sourceUrl = (formData.get("sourceUrl") as string) || undefined;

  if (!(file instanceof File)) {
    return jsonError("No file provided.", 422);
  }
  if (file.size === 0) return jsonError("The uploaded file is empty.", 422);
  if (file.size > MAX_SIZE_BYTES) {
    return jsonError("File exceeds the 15MB upload limit.", 413);
  }
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) {
    return jsonError("Only PDF documents are supported for the summarizer at this time.", 415);
  }

  const [doc] = await db
    .insert(documents)
    .values({
      ownerId: user.id,
      title: file.name.replace(/\.pdf$/i, ""),
      filename: file.name,
      mimeType: file.type || "application/pdf",
      sizeBytes: file.size,
      sourceOrg,
      sourceUrl,
      status: "processing",
    })
    .returning();

  const [job] = await db
    .insert(documentProcessingJobs)
    .values({ documentId: doc.id, status: "processing" })
    .returning();

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Dynamic import keeps the PDF parser out of the edge bundle.
    const { PDFParse } = await import("pdf-parse");
    const parser = new PDFParse({ data: buffer });
    const parsed = await parser.getText();
    await parser.destroy();

    const text: string = parsed.text || "";
    const pageCount: number = parsed.total || parsed.pages?.length || 1;

    const perPageChunks = parsed.pages.flatMap((page) =>
      chunkText(page.text || "").map((content) => ({
        documentId: doc.id,
        pageNumber: page.num,
        content,
      }))
    );

    if (perPageChunks.length > 0) {
      await db.insert(documentChunks).values(perPageChunks);
    }

    const summary = text.length > 0 ? composeExtractiveSummary(text) : "No extractable text was found in this PDF.";

    await db
      .update(documents)
      .set({ status: "indexed", pageCount, summary })
      .where(eq(documents.id, doc.id));
    await db
      .update(documentProcessingJobs)
      .set({ status: "completed", completedAt: new Date() })
      .where(eq(documentProcessingJobs.id, job.id));

    await logAuditEvent({
      actorId: user.id,
      actorEmail: user.email,
      action: "document.upload",
      targetType: "document",
      targetId: doc.id,
      metadata: { filename: file.name, pageCount },
    });

    const [updatedDoc] = await db.select().from(documents).where(eq(documents.id, doc.id)).limit(1);
    return jsonOk({ document: updatedDoc }, 201);
  } catch (err) {
    console.error("PDF processing failed", err);
    await db.update(documents).set({ status: "failed" }).where(eq(documents.id, doc.id));
    await db
      .update(documentProcessingJobs)
      .set({ status: "failed", errorMessage: String(err), completedAt: new Date() })
      .where(eq(documentProcessingJobs.id, job.id));
    return jsonError("Failed to process the uploaded PDF.", 500);
  }
}

function composeExtractiveSummary(text: string, maxSentences = 6): string {
  const sentences = text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 40);

  if (sentences.length <= maxSentences) return sentences.join(" ");

  // Simple extractive heuristic: prioritise sentences containing groundwater
  // keywords and numeric data, which tend to be information-dense.
  const keywords = ["groundwater", "water level", "recharge", "aquifer", "district", "mm", "meter", "metre", "%"];
  const scored = sentences.map((s, idx) => {
    const lower = s.toLowerCase();
    let score = keywords.reduce((acc, k) => acc + (lower.includes(k) ? 1 : 0), 0);
    score += idx < 3 ? 1 : 0; // slight boost to opening sentences
    return { s, score, idx };
  });

  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSentences)
    .sort((a, b) => a.idx - b.idx)
    .map((x) => x.s);

  return top.join(" ");
}
