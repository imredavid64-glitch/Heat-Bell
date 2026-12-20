import Link from "next/link";
import { LevelPill, SchoolView } from "@/components/SchoolView";
import { REPLAYS, findSeed } from "@/data/schools";
import air from "@/data/fixtures/dhaka-2024-04-aq.json";
import weather from "@/data/fixtures/dhaka-2024-04-weather.json";
import { parseHourly, type AirResponse, type WeatherResponse } from "@/lib/data/openmeteo";
import { langParam, link, one, type SP } from "@/lib/query";
import { specFromSeed } from "@/lib/schoolSpec";
import { plansFromPoints } from "@/lib/service";

export const metadata = { title: "Replay: Bangladesh, April 2024" };

export default async function Replay({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const scenario = REPLAYS[0];
  const school = findSeed(scenario.schoolId)!;
  const points = parseHourly(weather as unknown as WeatherResponse, air as unknown as AirResponse);
  const days = plansFromPoints(school, points, school.countryCode);
  const day = one(sp.day) ?? scenario.focus;
  const lang = langParam(sp.lang, school.lang);

  const rows = days.map((d) => {
    const inDay = d.hours.filter((h) => h.hour >= 8 && h.hour < 13);
    const maxT = Math.max(...d.hours.map((h) => h.tempC));
    const maxWbgt = Math.max(...inDay.map((h) => h.wbgtSunC));
    return { d, maxT, maxWbgt, hit: d.plan.referenceTriggersHit.length > 0 };
  });

  return (
    <>
      <h1>{scenario.title}</h1>
      <p>{scenario.blurb}</p>
      <p className="muted">
        Data: Open-Meteo reanalysis and air-quality archive for Dhaka, {scenario.start} to {scenario.end}, for the demo school below. Reanalysis smooths
        extremes, so a weather station may have read a degree or two higher.
      </p>

      <div className="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Heat Bell level</th>
              <th>Hottest hour</th>
              <th>Peak outdoor WBGT, school hours</th>
              <th>Did the single 42 °C rule fire?</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ d, maxT, maxWbgt, hit }) => (
              <tr key={d.date}>
                <td>
                  <Link href={link("/replay", { day: d.date, lang })}>{d.date}</Link>
                </td>
                <td>
                  <LevelPill level={d.plan.peakLevel} />
                </td>
                <td>{maxT.toFixed(1)} °C</td>
                <td>{maxWbgt.toFixed(1)} °C</td>
                <td>{hit ? "Yes" : "No, rule silent"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">
        The 42 °C figure is the national trigger reported in the press at the time; it is shown here as a reference, not as an official rule we have
        verified. Heat Bell flags the days that a single air-temperature number misses, because humidity and sun decide how hot a child&rsquo;s body gets.
      </p>

      <SchoolView
        archived
        spec={{ ...specFromSeed(school), place: "Dhaka (archived data)" }}
        days={days}
        day={day}
        lang={lang}
        href={(c) => link("/replay", { day: c.day ?? day, lang: c.lang ?? lang })}
      />
    </>
  );
}
