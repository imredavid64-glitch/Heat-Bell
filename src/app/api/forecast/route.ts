import { NextResponse } from "next/server";
import { findSeed } from "@/data/schools";
import { fetchForecast } from "@/lib/data/openmeteo";
import { typicalSchool } from "@/lib/profile";
import { plansFromPoints } from "@/lib/service";

/** GET /api/forecast?school=dhaka-mirpur  or  ?lat=23.8&lon=90.4&cc=BD  ->  per-day plans as JSON. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const seed = findSeed(q.get("school") ?? "");
  let lat: number, lon: number, cc: string | undefined;
  let school;
  if (seed) {
    ({ lat, lon } = seed);
    cc = seed.countryCode;
    school = seed;
  } else {
    lat = Number(q.get("lat"));
    lon = Number(q.get("lon"));
    cc = q.get("cc")?.toUpperCase() || undefined;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return NextResponse.json({ error: "Pass ?school=<id> or ?lat=&lon=" }, { status: 400 });
    }
    school = typicalSchool("School", q.get("level") === "secondary" ? "secondary" : "primary", q.get("cooled") === "1");
  }
  try {
    const days = plansFromPoints(school, await fetchForecast(lat, lon, 5), cc);
    return NextResponse.json({ school: school.name, days: days.map((d) => ({ date: d.date, plan: d.plan })) });
  } catch {
    return NextResponse.json({ error: "Forecast service unavailable" }, { status: 502 });
  }
}
