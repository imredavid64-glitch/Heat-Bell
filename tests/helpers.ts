import type { HourlyPoint, SchoolProfile } from "@/lib/heat/types";

/** A 24 h synthetic day: sine temperature peaking at 14:00, sun between 06:00 and 18:00. */
export function syntheticDay(opts: {
  date?: string;
  minC: number;
  maxC: number;
  rh?: number;
  windMs?: number;
  aqi?: number | ((hour: number) => number);
}): HourlyPoint[] {
  const date = opts.date ?? "2027-04-28";
  return Array.from({ length: 24 }, (_, h) => {
    const t = opts.minC + ((opts.maxC - opts.minC) * (1 + Math.sin(((h - 8) / 24) * 2 * Math.PI))) / 2;
    const solar = h >= 6 && h <= 18 ? 950 * Math.sin(((h - 6) / 12) * Math.PI) : 0;
    const aqi = typeof opts.aqi === "function" ? opts.aqi(h) : opts.aqi;
    return {
      time: `${date}T${String(h).padStart(2, "0")}:00`,
      tempC: t,
      rh: opts.rh ?? 50,
      windMs: opts.windMs ?? 2,
      solarWm2: solar,
      aqi: aqi ?? null,
    };
  });
}

export const SCHOOL: SchoolProfile = {
  name: "Test Primary School",
  level: "primary",
  start: "08:00",
  end: "14:00",
  outdoorPeriods: [
    { name: "PE", start: "10:00", end: "11:00", vigorous: true },
    { name: "Recess", start: "12:00", end: "12:30", vigorous: false },
  ],
  cooledClassrooms: false,
};
