import { sql } from "drizzle-orm";
import { db } from "@/db";
import {
  users,
  conversations,
  documents,
  groundwaterObservations,
  datasetImportJobs,
  documentProcessingJobs,
  messages,
  auditLogs,
} from "@/db/schema";
import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";
import { getAiConfig } from "@/lib/ai/provider";
import { desc } from "drizzle-orm";

export async function GET() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  const [userStats, convStats, docStats, obsStats, failedJobs, msgStats, recentAudit] =
    await Promise.all([
      db.execute(sql`
        select
          count(*)::int as total,
          count(*) filter (where status = 'active')::int as active,
          count(*) filter (where status = 'suspended')::int as suspended,
          count(*) filter (where created_at > now() - interval '30 days')::int as new_registrations
        from ${users}
      `),
      db.execute(sql`select count(*)::int as total from ${conversations}`),
      db.execute(sql`
        select
          count(*)::int as total,
          count(*) filter (where status = 'indexed')::int as indexed
        from ${documents}
      `),
      db.execute(sql`select count(*)::int as total from ${groundwaterObservations}`),
      db.execute(sql`
        select
          count(*) filter (where status = 'failed')::int as failed_docs
        from ${documentProcessingJobs}
      `),
      db.execute(sql`select count(*)::int as total from ${messages} where role = 'assistant'`),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(10),
    ]);

  const datasetJobs = await db.select().from(datasetImportJobs).orderBy(desc(datasetImportJobs.createdAt)).limit(5);

  const userRow = userStats.rows[0] as Record<string, number>;
  const convRow = convStats.rows[0] as Record<string, number>;
  const docRow = docStats.rows[0] as Record<string, number>;
  const obsRow = obsStats.rows[0] as Record<string, number>;
  const failedRow = failedJobs.rows[0] as Record<string, number>;
  const msgRow = msgStats.rows[0] as Record<string, number>;

  return jsonOk({
    users: {
      total: userRow.total,
      active: userRow.active,
      suspended: userRow.suspended,
      newRegistrations30d: userRow.new_registrations,
    },
    conversations: { total: convRow.total },
    documents: { total: docRow.total, indexed: docRow.indexed, failedJobs: failedRow.failed_docs },
    groundwater: { totalObservations: obsRow.total },
    datasetImports: datasetJobs,
    aiRequests: { totalAssistantResponses: msgRow.total },
    aiConfig: getAiConfig(),
    serviceHealth: { database: "connected", aiProvider: getAiConfig().provider },
    recentAdminEvents: recentAudit,
  });
}
