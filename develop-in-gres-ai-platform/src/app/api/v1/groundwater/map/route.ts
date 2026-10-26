import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { groundwaterStations, groundwaterObservations } from "@/db/schema";
import { requireUser, jsonError, jsonOk } from "@/lib/api";

export async function GET(req: Request) {
  const user = await requireUser();
  if (!user) return jsonError("Not authenticated.", 401);

  const url = new URL(req.url);
  const state = url.searchParams.get("state");
  const district = url.searchParams.get("district");

  const filters = [];
  if (state) filters.push(eq(groundwaterStations.state, state));
  if (district) filters.push(eq(groundwaterStations.district, district));

  const stations = await db
    .select()
    .from(groundwaterStations)
    .where(filters.length ? and(...filters) : undefined);

  const stationsWithLatest = await Promise.all(
    stations.map(async (station) => {
      const [latest] = await db
        .select()
        .from(groundwaterObservations)
        .where(eq(groundwaterObservations.stationId, station.id))
        .orderBy(desc(groundwaterObservations.observedOn))
        .limit(1);
      return { ...station, latestObservation: latest ?? null };
    })
  );

  return jsonOk({ stations: stationsWithLatest });
}
