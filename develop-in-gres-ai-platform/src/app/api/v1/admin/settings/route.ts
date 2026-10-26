import { eq } from "drizzle-orm";
import { db } from "@/db";
import { systemSettings } from "@/db/schema";
import { requireAdmin, isErrorResult, jsonOk, jsonError } from "@/lib/api";
import { adminSettingsSchema } from "@/lib/validation";
import { logAuditEvent } from "@/lib/auth/audit";

async function getOrCreateSettings() {
  const [existing] = await db.select().from(systemSettings).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(systemSettings).values({ id: "singleton" }).returning();
  return created;
}

export async function GET() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;
  const settings = await getOrCreateSettings();
  return jsonOk({ settings });
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  const body = await req.json().catch(() => ({}));
  const parsed = adminSettingsSchema.safeParse(body);
  if (!parsed.success) return jsonError("Invalid input.", 422);

  await getOrCreateSettings();
  const [updated] = await db
    .update(systemSettings)
    .set({ ...parsed.data, updatedAt: new Date(), updatedBy: admin.id })
    .where(eq(systemSettings.id, "singleton"))
    .returning();

  await logAuditEvent({
    actorId: admin.id,
    actorEmail: admin.email,
    action: "admin.settings.update",
    metadata: parsed.data,
  });

  return jsonOk({ settings: updated });
}
