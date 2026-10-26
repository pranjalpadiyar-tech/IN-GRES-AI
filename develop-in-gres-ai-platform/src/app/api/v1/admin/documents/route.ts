import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { documents, users } from "@/db/schema";
import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";

export async function GET() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  const rows = await db
    .select({
      id: documents.id,
      title: documents.title,
      sourceOrg: documents.sourceOrg,
      status: documents.status,
      pageCount: documents.pageCount,
      approved: documents.approved,
      createdAt: documents.createdAt,
      ownerName: users.name,
      ownerEmail: users.email,
    })
    .from(documents)
    .leftJoin(users, eq(documents.ownerId, users.id))
    .orderBy(desc(documents.createdAt))
    .limit(200);

  return jsonOk({ documents: rows });
}
