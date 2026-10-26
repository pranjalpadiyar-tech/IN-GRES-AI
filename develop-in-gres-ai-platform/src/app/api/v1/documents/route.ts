import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";

export async function GET() {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const rows = await db
    .select()
    .from(documents)
    .where(eq(documents.ownerId, user.id))
    .orderBy(desc(documents.createdAt));

  return jsonOk({ documents: rows });
}
