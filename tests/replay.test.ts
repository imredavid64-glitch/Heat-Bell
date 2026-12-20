import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { groupByDate, parseHourly, airUrl, forecastUrl } from "@/lib/data/openmeteo";
import { planDay } from "@/lib/heat/recommend";
import { assessHours } from "@/lib/heat/risk";
import { getPack } from "@/lib/heat/rules";
import { SCHOOL } from "./helpers";

const load = (f: string) => JSON.parse(readFileSync(join(__dirname, "..", "src", "data", "fixtures", f), "utf8"));
const points = parseHourly(load("dhaka-2024-04-weather.json"), load("dhaka-2024-04-aq.json"));

describe("Open-Meteo parsing (real Dhaka, 26-30 Apr 2024)", () => {
  it("joins weather and air quality on local time", () => {
    expect(points).toHaveLength(120);
    const p = points.find((x) => x.time === "2024-04-29T13:00")!;
    expect(p).toMatchObject({ tempC: 40.4, rh: 22, aqi: 100 });
    expect(p.solarWm2).toBe(902);
  });

  it("groups by local date", () => {
    expect([...groupByDate(points).keys()]).toEqual([
      "2024-04-26",
      "2024-04-27",
      "2024-04-28",
      "2024-04-29",
      "2024-04-30",
    ]);
  });

  it("keeps the heat forecast when air quality is unavailable", () => {
    const noAir = parseHourly(load("dhaka-2024-04-weather.json"), null);
    expect(noAir).toHaveLength(120);
    expect(noAir.every((p) => p.aqi === null)).toBe(true);
  });

  it("drops hours whose core weather value is missing", () => {
    const w = load("dhaka-2024-04-weather.json");
    w.hourly.temperature_2m[0] = null;
    expect(parseHourly(w)).toHaveLength(119);
  });
});

describe("replay: the April 2024 Bangladesh heatwave", () => {
  const pack = getPack("BD");
  const days = groupByDate(points);
  const plan = (d: string) => planDay(SCHOOL, assessHours(days.get(d)!, pack), pack);

  it("flags every school day of the wave as at least high risk", () => {
    for (const d of days.keys()) expect(plan(d).peakLevel, d).toBeGreaterThanOrEqual(2);
  });

  it("recommends concrete changes, each with a reason", () => {
    const p = plan("2024-04-29");
    expect(p.actions.length).toBeGreaterThan(0);
    for (const a of p.actions) expect(a.why).toMatch(/\d/);
  });

  it("the ministry's 42 C trigger is NOT reached by the reanalysis data, but Heat Bell still acts", () => {
    // Reanalysis peaks near 40 C; the old single-number rule would have stayed silent here.
    const p = plan("2024-04-29");
    expect(p.referenceTriggersHit).toHaveLength(0);
    expect(p.peakLevel).toBeGreaterThanOrEqual(3);
  });
});

describe("URL builders", () => {
  it("request m/s wind and local timezone", () => {
    const u = forecastUrl(23.8, 90.4);
    expect(u).toContain("wind_speed_unit=ms");
    expect(u).toContain("timezone=auto");
  });

  it("use a date range for history and forecast_days for the future", () => {
    expect(airUrl(1, 2, { start: "2024-04-26", end: "2024-04-30" })).toContain("start_date=2024-04-26");
    expect(airUrl(1, 2, {})).toContain("forecast_days=5");
  });
});
