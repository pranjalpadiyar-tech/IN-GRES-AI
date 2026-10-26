import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";
import { updateMeSchema } from "@/lib/validation";

export async function GET() {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const [fullUser] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!fullUser) return jsonError("User not found.", 404);

  const { passwordHash: _passwordHash, ...safeUser } = fullUser;
  void _passwordHash;
  return jsonOk({ user: safeUser });
}

export async function PATCH(req: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const body = await req.json().catch(() => ({}));
  const parsed = updateMeSchema.safeParse(body);
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid input.", 422);

  // Users may never set their own role or status via this endpoint.
  const [updated] = await db
    .update(users)
    .set({ ...parsed.data, updatedAt: new Date() })
    .where(eq(users.id, user.id))
    .returning();

  const { passwordHash: _passwordHash, ...safeUser } = updated;
  void _passwordHash;
  return jsonOk({ user: safeUser });
}
