import { NextResponse } from "next/server";
import { findSeed } from "@/data/schools";
import { fetchForecast } from "@/lib/data/openmeteo";
import { parseSpecFromParams, specFromSeed } from "@/lib/schoolSpec";
import { plansFromPoints } from "@/lib/service";

/**
 * GET /api/forecast?school=dhaka-mirpur
 * GET /api/forecast?lat=23.8&lon=90.4&cc=BD[&name=&level=&cooled=1&start=&end=&p=PE,10:00,11:00,1]
 * Returns per-day plans as JSON.
 */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const seed = findSeed(q.get("school") ?? "");
  const spec = seed ? specFromSeed(seed) : parseSpecFromParams(q);
  if (!spec) return NextResponse.json({ error: "Pass ?school=<id> or ?lat=&lon=" }, { status: 400 });
  try {
    const days = plansFromPoints(spec.profile, await fetchForecast(spec.lat, spec.lon, 5), spec.cc);
    return NextResponse.json({ school: spec.name, days: days.map((d) => ({ date: d.date, plan: d.plan })) });
  } catch {
    return NextResponse.json({ error: "Forecast service unavailable" }, { status: 502 });
  }
}
