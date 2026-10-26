import { desc } from "drizzle-orm";
import { db } from "@/db";
import { groundwaterDatasets, datasetImportJobs } from "@/db/schema";
import { requireAdmin, isErrorResult, jsonOk } from "@/lib/api";

export async function GET() {
  const admin = await requireAdmin();
  if (isErrorResult(admin)) return admin.error;

  const [datasets, jobs] = await Promise.all([
    db.select().from(groundwaterDatasets).orderBy(desc(groundwaterDatasets.createdAt)),
    db.select().from(datasetImportJobs).orderBy(desc(datasetImportJobs.createdAt)).limit(50),
  ]);

  return jsonOk({ datasets, importJobs: jobs });
}
