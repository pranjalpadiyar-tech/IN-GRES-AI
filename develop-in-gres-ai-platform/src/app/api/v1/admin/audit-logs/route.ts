import { desc } from "drizzle-orm";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";

export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  const url = new URL(req.url);
  const page = Math.max(1, Number(url.searchParams.get("page") || "1"));
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || "25")));

  const rows = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return jsonOk({ auditLogs: rows, page, pageSize });
}
