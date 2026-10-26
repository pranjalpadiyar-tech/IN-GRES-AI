import { sql } from "drizzle-orm";
import { db } from "@/db";
import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";
import { getAiConfig } from "@/lib/ai/provider";
import { googleOAuthConfigured } from "@/lib/auth/google";

export async function GET() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  let databaseStatus: "connected" | "error" = "connected";
  const start = Date.now();
  try {
    await db.execute(sql`select 1`);
  } catch {
    databaseStatus = "error";
  }
  const latencyMs = Date.now() - start;

  const aiConfig = getAiConfig();

  return jsonOk({
    database: { status: databaseStatus, latencyMs },
    ai: { ...aiConfig, lastSuccessfulRequest: null },
    googleOAuth: { configured: googleOAuthConfigured() },
    emailProvider: { configured: Boolean(process.env.SMTP_HOST || process.env.EMAIL_PROVIDER) },
    uptimeSeconds: Math.floor(process.uptime()),
    nodeEnv: process.env.NODE_ENV,
  });
}
