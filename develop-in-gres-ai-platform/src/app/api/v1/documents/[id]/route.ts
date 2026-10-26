import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { documents, documentChunks } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";
import { isAdminRole } from "@/lib/auth/rbac";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);
  const { id } = await params;

  const [doc] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  if (!doc) return jsonError("Document not found.", 404);
  if (doc.ownerId !== user.id && !isAdminRole(user.role)) {
    return jsonError("You do not have access to this document.", 403);
  }

  const chunks = await db
    .select()
    .from(documentChunks)
    .where(eq(documentChunks.documentId, id))
    .orderBy(asc(documentChunks.pageNumber));

  return jsonOk({ document: doc, chunks });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);
  const { id } = await params;

  const [doc] = await db.select().from(documents).where(eq(documents.id, id)).limit(1);
  if (!doc) return jsonError("Document not found.", 404);
  if (doc.ownerId !== user.id && !isAdminRole(user.role)) {
    return jsonError("You do not have access to this document.", 403);
  }

  await db.delete(documents).where(eq(documents.id, id));
  return jsonOk({ success: true });
}
