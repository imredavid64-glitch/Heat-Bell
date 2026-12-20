import { heatIndexC, wbgtShadeC, wbgtSunC } from "./physics";
import type { RulePack } from "./rules/types";
import type { Driver, HourAssessment, HourlyPoint, RiskLevel } from "./types";

/** Number of band lower-bounds the value has reached. */
export function levelFor(value: number, bands: readonly number[]): RiskLevel {
  let level = 0;
  for (const b of bands) if (value >= b) level++;
  return level as RiskLevel;
}

const max = (...levels: RiskLevel[]) => Math.max(...levels) as RiskLevel;

function driver(
  kind: Driver["kind"],
  value: number,
  unit: string,
  bands: readonly number[],
): Driver | null {
  const level = levelFor(value, bands);
  if (level === 0) return null;
  return { kind, level, value, unit, threshold: bands[level - 1] };
}

export function hourOf(time: string): number {
  return Number(time.slice(11, 13));
}

export function assessHour(p: HourlyPoint, pack: RulePack): HourAssessment {
  const hi = heatIndexC(p.tempC, p.rh);
  const shade = wbgtShadeC(p.tempC, p.rh);
  const sun = wbgtSunC(p.tempC, p.rh, p.solarWm2, p.windMs);
  const aqi = p.aqi ?? null;

  const wbgtD = driver("wbgt", sun, "°C", pack.wbgtBandsC);
  const hiD = driver("heat_index", hi, "°C", pack.heatIndexBandsC);
  const aqiD = aqi === null ? null : driver("aqi", aqi, "", pack.aqiBands);
  const drivers = [wbgtD, hiD, aqiD].filter((d): d is Driver => d !== null);

  const heatLevel = max(wbgtD?.level ?? 0, hiD?.level ?? 0);
  const aqiLevel = aqiD?.level ?? 0;
  const indoorHeatLevel = max(
    levelFor(shade, pack.wbgtBandsC),
    levelFor(hi, pack.heatIndexBandsC),
  );

  return {
    time: p.time,
    hour: hourOf(p.time),
    level: max(heatLevel, aqiLevel),
    heatLevel,
    aqiLevel,
    indoorHeatLevel,
    tempC: p.tempC,
    rh: p.rh,
    heatIndexC: hi,
    wbgtShadeC: shade,
    wbgtSunC: sun,
    aqi,
    drivers,
  };
}

export function assessHours(points: HourlyPoint[], pack: RulePack): HourAssessment[] {
  return points.map((p) => assessHour(p, pack));
}

/** The driver that set the level: highest level wins, ties go to wbgt, heat_index, aqi. */
export function worstDriver(a: HourAssessment): Driver | null {
  const order = { wbgt: 0, heat_index: 1, aqi: 2 } as const;
  return (
    [...a.drivers].sort((x, y) => y.level - x.level || order[x.kind] - order[y.kind])[0] ?? null
  );
}
