// Seeds a demonstration groundwater monitoring dataset so the Analytics and
// Map pages have real, queryable data to render. These are NOT live CGWB
// readings — they are plausible, clearly-labelled sample data that mimics
// the shape and seasonal behaviour of real groundwater level monitoring.
//
// Run with: npx tsx scripts/seed-groundwater.ts

import "dotenv/config";
import { db, pool } from "../src/db";
import { groundwaterStations, groundwaterObservations, groundwaterDatasets } from "../src/db/schema";
import { sql } from "drizzle-orm";

type StationSeed = {
  code: string;
  name: string;
  state: string;
  district: string;
  lat: number;
  lon: number;
  aquifer: string;
  baseline: number; // typical water level depth in metres below ground level
  trend: number; // metres/year drift (positive = deepening / declining)
};

const STATIONS: StationSeed[] = [
  { code: "MP-IND-01", name: "Indore Urban Observation Well", state: "Madhya Pradesh", district: "Indore", lat: 22.7196, lon: 75.8577, aquifer: "Basalt (Deccan Trap)", baseline: 12.5, trend: 0.35 },
  { code: "MP-BPL-01", name: "Bhopal Lake Catchment Well", state: "Madhya Pradesh", district: "Bhopal", lat: 23.2599, lon: 77.4126, aquifer: "Basalt (Deccan Trap)", baseline: 8.2, trend: 0.1 },
  { code: "MP-UJN-01", name: "Ujjain Malwa Plateau Well", state: "Madhya Pradesh", district: "Ujjain", lat: 23.1765, lon: 75.7885, aquifer: "Basalt (Deccan Trap)", baseline: 14.1, trend: 0.4 },
  { code: "PB-LDH-01", name: "Ludhiana Agricultural Belt Well", state: "Punjab", district: "Ludhiana", lat: 30.901, lon: 75.8573, aquifer: "Alluvium", baseline: 18.4, trend: 0.65 },
  { code: "PB-AMR-01", name: "Amritsar Canal Command Well", state: "Punjab", district: "Amritsar", lat: 31.634, lon: 74.8723, aquifer: "Alluvium", baseline: 16.2, trend: 0.55 },
  { code: "HR-KNL-01", name: "Karnal Rice Belt Well", state: "Haryana", district: "Karnal", lat: 29.6857, lon: 76.9905, aquifer: "Alluvium", baseline: 15.9, trend: 0.5 },
  { code: "RJ-JPR-01", name: "Jaipur Semi-Arid Well", state: "Rajasthan", district: "Jaipur", lat: 26.9124, lon: 75.7873, aquifer: "Granite/Alluvium", baseline: 22.6, trend: 0.6 },
  { code: "RJ-JDH-01", name: "Jodhpur Desert Margin Well", state: "Rajasthan", district: "Jodhpur", lat: 26.2389, lon: 73.0243, aquifer: "Sandstone", baseline: 28.3, trend: 0.45 },
  { code: "MH-PUN-01", name: "Pune Deccan Observation Well", state: "Maharashtra", district: "Pune", lat: 18.5204, lon: 73.8567, aquifer: "Basalt (Deccan Trap)", baseline: 9.8, trend: 0.15 },
  { code: "MH-NGP-01", name: "Nagpur Vidarbha Well", state: "Maharashtra", district: "Nagpur", lat: 21.1458, lon: 79.0882, aquifer: "Basalt (Deccan Trap)", baseline: 10.5, trend: 0.2 },
  { code: "KA-BLR-01", name: "Bengaluru Urban Well", state: "Karnataka", district: "Bengaluru Urban", lat: 12.9716, lon: 77.5946, aquifer: "Granite/Gneiss", baseline: 19.7, trend: 0.5 },
  { code: "KA-MYS-01", name: "Mysuru Cauvery Basin Well", state: "Karnataka", district: "Mysuru", lat: 12.2958, lon: 76.6394, aquifer: "Granite/Gneiss", baseline: 11.3, trend: 0.1 },
  { code: "TN-CHN-01", name: "Chennai Coastal Well", state: "Tamil Nadu", district: "Chennai", lat: 13.0827, lon: 80.2707, aquifer: "Coastal Alluvium", baseline: 7.9, trend: 0.25 },
  { code: "TN-CBE-01", name: "Coimbatore Noyyal Basin Well", state: "Tamil Nadu", district: "Coimbatore", lat: 11.0168, lon: 76.9558, aquifer: "Granite/Gneiss", baseline: 16.8, trend: 0.3 },
  { code: "AP-VSP-01", name: "Visakhapatnam Coastal Well", state: "Andhra Pradesh", district: "Visakhapatnam", lat: 17.6868, lon: 83.2185, aquifer: "Coastal Alluvium", baseline: 6.4, trend: 0.05 },
  { code: "TG-HYD-01", name: "Hyderabad Deccan Well", state: "Telangana", district: "Hyderabad", lat: 17.385, lon: 78.4867, aquifer: "Granite", baseline: 13.9, trend: 0.3 },
  { code: "GJ-AMD-01", name: "Ahmedabad Sabarmati Belt Well", state: "Gujarat", district: "Ahmedabad", lat: 23.0225, lon: 72.5714, aquifer: "Alluvium", baseline: 20.1, trend: 0.4 },
  { code: "GJ-RJK-01", name: "Rajkot Saurashtra Well", state: "Gujarat", district: "Rajkot", lat: 22.3039, lon: 70.8022, aquifer: "Basalt", baseline: 17.5, trend: 0.5 },
  { code: "UP-LKO-01", name: "Lucknow Gangetic Plain Well", state: "Uttar Pradesh", district: "Lucknow", lat: 26.8467, lon: 80.9462, aquifer: "Alluvium", baseline: 11.2, trend: 0.3 },
  { code: "UP-VNS-01", name: "Varanasi Ganga Belt Well", state: "Uttar Pradesh", district: "Varanasi", lat: 25.3176, lon: 82.9739, aquifer: "Alluvium", baseline: 9.1, trend: 0.15 },
  { code: "WB-KOL-01", name: "Kolkata Delta Well", state: "West Bengal", district: "Kolkata", lat: 22.5726, lon: 88.3639, aquifer: "Deltaic Alluvium", baseline: 5.8, trend: 0.1 },
  { code: "BR-PAT-01", name: "Patna Ganga Plain Well", state: "Bihar", district: "Patna", lat: 25.5941, lon: 85.1376, aquifer: "Alluvium", baseline: 7.2, trend: 0.08 },
  { code: "AS-GHY-01", name: "Guwahati Brahmaputra Belt Well", state: "Assam", district: "Kamrup Metropolitan", lat: 26.1445, lon: 91.7362, aquifer: "Alluvium", baseline: 4.5, trend: -0.05 },
  { code: "KL-EKM-01", name: "Ernakulam Backwater Well", state: "Kerala", district: "Ernakulam", lat: 9.9816, lon: 76.2999, aquifer: "Laterite/Alluvium", baseline: 6.1, trend: 0.05 },
];

function seededRandom(seedStr: string) {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
}

async function main() {
  console.log("Seeding IN-GRES AI demonstration groundwater dataset...");

  const [dataset] = await db
    .insert(groundwaterDatasets)
    .values({
      name: "IN-GRES AI Demonstration Monitoring Network",
      description:
        "A sample multi-state groundwater monitoring network with simulated seasonal time series for product demonstration. Not sourced from a live CGWB feed.",
      rowCount: 0,
    })
    .returning();

  let totalObservations = 0;

  for (const station of STATIONS) {
    const [created] = await db
      .insert(groundwaterStations)
      .values({
        stationCode: station.code,
        name: station.name,
        state: station.state,
        district: station.district,
        lat: station.lat,
        lon: station.lon,
        aquiferType: station.aquifer,
        agency: "Central Ground Water Board (demo dataset)",
      })
      .onConflictDoNothing({ target: groundwaterStations.stationCode })
      .returning();

    if (!created) continue;

    const rand = seededRandom(station.code);
    const rows: (typeof groundwaterObservations.$inferInsert)[] = [];

    for (let year = 2019; year <= 2024; year++) {
      const yearsElapsed = year - 2019;
      // Pre-monsoon (May): lowest levels (deepest water table)
      const preMonsoon = station.baseline + yearsElapsed * station.trend + 2.5 + (rand() - 0.5) * 1.5;
      // Post-monsoon (November): recovery from rainfall infiltration
      const postMonsoon = station.baseline + yearsElapsed * station.trend - 1.8 + (rand() - 0.5) * 1.2;

      rows.push({
        stationId: created.id,
        observedOn: `${year}-05-15`,
        waterLevelM: Number(Math.max(0.5, preMonsoon).toFixed(2)),
        season: "pre-monsoon",
        source: "Demonstration dataset",
      });
      rows.push({
        stationId: created.id,
        observedOn: `${year}-11-15`,
        waterLevelM: Number(Math.max(0.5, postMonsoon).toFixed(2)),
        season: "post-monsoon",
        source: "Demonstration dataset",
      });
    }

    await db.insert(groundwaterObservations).values(rows);
    totalObservations += rows.length;
  }

  await db
    .update(groundwaterDatasets)
    .set({ rowCount: totalObservations })
    .where(sql`${groundwaterDatasets.id} = ${dataset.id}`);

  console.log(`Seeded ${STATIONS.length} stations and ${totalObservations} observations.`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
