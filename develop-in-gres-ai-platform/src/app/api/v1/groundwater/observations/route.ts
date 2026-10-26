import { and, asc, eq, gte, lte, desc } from "drizzle-orm";
import { db } from "@/db";
import { groundwaterObservations, groundwaterStations } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const url = new URL(req.url);
  const state = url.searchParams.get("state");
  const district = url.searchParams.get("district");
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const page = Math.max(1, Number(url.searchParams.get("page") || "1"));
  const pageSize = Math.min(200, Math.max(1, Number(url.searchParams.get("pageSize") || "50")));

  const stationFilters = [];
  if (state) stationFilters.push(eq(groundwaterStations.state, state));
  if (district) stationFilters.push(eq(groundwaterStations.district, district));

  const stations = await db
    .select()
    .from(groundwaterStations)
    .where(stationFilters.length ? and(...stationFilters) : undefined);

  if (stations.length === 0) return jsonOk({ observations: [], total: 0, page, pageSize });

  const stationIds = stations.map((s) => s.id);
  const stationById = new Map(stations.map((s) => [s.id, s]));

  const obsFilters = [];
  if (from) obsFilters.push(gte(groundwaterObservations.observedOn, from));
  if (to) obsFilters.push(lte(groundwaterObservations.observedOn, to));

  const allObs = await db
    .select()
    .from(groundwaterObservations)
    .where(obsFilters.length ? and(...obsFilters) : undefined)
    .orderBy(desc(groundwaterObservations.observedOn));

  const filtered = allObs.filter((o) => stationIds.includes(o.stationId));
  const total = filtered.length;
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize).map((o) => ({
    ...o,
    station: stationById.get(o.stationId),
  }));

  return jsonOk({ observations: paged, total, page, pageSize });
}
