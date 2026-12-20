import Link from "next/link";
import MapLoader from "@/components/MapLoader";
import type { Pin } from "@/components/Map";
import { LevelPill } from "@/components/SchoolView";
import { SEED_SCHOOLS } from "@/data/schools";
import { fetchForecast } from "@/lib/data/openmeteo";
import { LEVEL_NAMES } from "@/lib/heat/types";
import { plansFromPoints } from "@/lib/service";

export const metadata = { title: "Risk map" };
// Without this the page is built once at deploy time and never refreshed.
export const revalidate = 1800;

export default async function MapPage() {
  const results = await Promise.allSettled(
    SEED_SCHOOLS.map(async (s) => plansFromPoints(s, await fetchForecast(s.lat, s.lon, 2), s.countryCode)[0]),
  );
  const pins: Pin[] = SEED_SCHOOLS.map((s, i) => {
    const r = results[i];
    const day = r.status === "fulfilled" ? r.value : undefined;
    return {
      id: s.id,
      name: s.name,
      city: s.city,
      lat: s.lat,
      lon: s.lon,
      level: day ? day.plan.peakLevel : null,
      levelName: day ? LEVEL_NAMES[day.plan.peakLevel] : "",
      headline: day ? day.plan.headline : "",
    };
  });
  const ranked = pins.filter((p) => p.level != null).sort((a, b) => (b.level ?? 0) - (a.level ?? 0));

  return (
    <>
      <div className="sectionhead">
        <div>
          <h1 style={{ marginBottom: ".2rem" }}>Today across the demo districts</h1>
          <p className="muted" style={{ margin: 0 }}>
            Each dot is a demo school, coloured by today&rsquo;s highest risk level during its school day. This is the view a district office would use to decide
            where to act first.
          </p>
        </div>
      </div>
      <section className="card" aria-labelledby="map">
        <h2 id="map" style={{ marginTop: 0 }}>
          Risk map
        </h2>
        <MapLoader pins={pins} />
      </section>
      <section className="card" aria-labelledby="ranked">
        <h2 id="ranked" style={{ marginTop: 0 }}>
          Most at risk first
        </h2>
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>School</th>
                <th>Level</th>
                <th>Advice</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((p) => (
                <tr key={p.id}>
                  <td>
                    <Link href={`/s/${p.id}`}>{p.city}</Link> <span className="muted">{p.name}</span>
                  </td>
                  <td>
                    <LevelPill level={p.level as 0 | 1 | 2 | 3 | 4} />
                  </td>
                  <td>{p.headline}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {ranked.length < pins.length && <p className="muted">{pins.length - ranked.length} school(s) have no forecast right now.</p>}
      </section>
    </>
  );
}
