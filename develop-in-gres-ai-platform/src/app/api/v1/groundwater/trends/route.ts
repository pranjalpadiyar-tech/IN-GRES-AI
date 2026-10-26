import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { groundwaterObservations, groundwaterStations } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const url = new URL(req.url);
  const state = url.searchParams.get("state");
  const district = url.searchParams.get("district");
  const groupBy = url.searchParams.get("groupBy") || "year"; // year | season | state

  const stationFilters = [];
  if (state) stationFilters.push(eq(groundwaterStations.state, state));
  if (district) stationFilters.push(eq(groundwaterStations.district, district));

  const stations = await db
    .select()
    .from(groundwaterStations)
    .where(stationFilters.length ? and(...stationFilters) : undefined);
  const stationIds = new Set(stations.map((s) => s.id));
  const stationById = new Map(stations.map((s) => [s.id, s]));

  const allObs = await db.select().from(groundwaterObservations);
  const filtered = allObs.filter((o) => stationIds.has(o.stationId));

  const buckets = new Map<string, { sum: number; count: number }>();

  for (const obs of filtered) {
    let key: string;
    const year = new Date(obs.observedOn).getFullYear();
    if (groupBy === "season") {
      key = `${year}-${obs.season ?? "unknown"}`;
    } else if (groupBy === "state") {
      key = stationById.get(obs.stationId)?.state ?? "unknown";
    } else {
      key = String(year);
    }
    const bucket = buckets.get(key) ?? { sum: 0, count: 0 };
    bucket.sum += obs.waterLevelM;
    bucket.count += 1;
    buckets.set(key, bucket);
  }

  const trend = Array.from(buckets.entries())
    .map(([key, { sum, count }]) => ({ key, averageWaterLevelM: Number((sum / count).toFixed(2)), samples: count }))
    .sort((a, b) => a.key.localeCompare(b.key));

  return jsonOk({ trend, groupBy, stationCount: stations.length });
}
