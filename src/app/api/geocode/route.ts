import { NextResponse } from "next/server";
import { searchPlaces } from "@/lib/data/openmeteo";

/** GET /api/geocode?q=Khulna  ->  matching places (Open-Meteo geocoding). */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ places: [] });
  try {
    return NextResponse.json({ places: await searchPlaces(q) });
  } catch {
    return NextResponse.json({ error: "Place search unavailable" }, { status: 502 });
  }
}
