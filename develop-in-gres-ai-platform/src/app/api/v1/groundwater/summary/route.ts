import { db } from "@/db";
import { groundwaterObservations, groundwaterStations } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";

export async function GET() {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const stations = await db.select().from(groundwaterStations);
  const observations = await db.select().from(groundwaterObservations);

  const states = new Set(stations.map((s) => s.state));
  const avgLevel =
    observations.length > 0
      ? observations.reduce((acc, o) => acc + o.waterLevelM, 0) / observations.length
      : 0;

  const byState = new Map<string, { sum: number; count: number }>();
  const stationById = new Map(stations.map((s) => [s.id, s]));
  for (const obs of observations) {
    const state = stationById.get(obs.stationId)?.state ?? "unknown";
    const bucket = byState.get(state) ?? { sum: 0, count: 0 };
    bucket.sum += obs.waterLevelM;
    bucket.count += 1;
    byState.set(state, bucket);
  }

  const stateSummary = Array.from(byState.entries())
    .map(([state, { sum, count }]) => ({ state, averageWaterLevelM: Number((sum / count).toFixed(2)), stations: count }))
    .sort((a, b) => a.state.localeCompare(b.state));

  return jsonOk({
    totalStations: stations.length,
    totalStates: states.size,
    totalObservations: observations.length,
    nationalAverageWaterLevelM: Number(avgLevel.toFixed(2)),
    stateSummary,
    note: "Demonstration dataset — connect the Admin > Groundwater Datasets import pipeline to a live CGWB/INGRES feed for production figures.",
  });
}
