import { and, asc, desc, eq, ilike, or, count } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";

export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  const url = new URL(req.url);
  const search = url.searchParams.get("search")?.trim();
  const role = url.searchParams.get("role");
  const status = url.searchParams.get("status");
  const page = Math.max(1, Number(url.searchParams.get("page") || "1"));
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize") || "20")));

  const filters = [];
  if (search) {
    filters.push(or(ilike(users.name, `%${search}%`), ilike(users.email, `%${search}%`)));
  }
  if (role) filters.push(eq(users.role, role as "user" | "researcher" | "admin" | "super_admin"));
  if (status) filters.push(eq(users.status, status as "active" | "suspended" | "deactivated"));

  const whereClause = filters.length ? and(...filters) : undefined;

  const [{ value: total }] = await db.select({ value: count() }).from(users).where(whereClause);

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
      language: users.language,
      createdAt: users.createdAt,
      lastLoginAt: users.lastLoginAt,
      emailVerified: users.emailVerified,
    })
    .from(users)
    .where(whereClause)
    .orderBy(desc(users.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  return jsonOk({ users: rows, total, page, pageSize });
}
