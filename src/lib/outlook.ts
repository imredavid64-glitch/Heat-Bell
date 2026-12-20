import type { RiskLevel } from "@/lib/heat/types";

/** One forecast day reduced to what the week view needs. */
export interface OutlookDay {
  date: string;
  peakLevel: number;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Short weekday name for a YYYY-MM-DD date. Parsed as UTC so the viewer's time zone cannot shift the day. */
export function weekdayShort(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) ? "" : WEEKDAYS[d.getUTCDay()];
}

export interface Outlook {
  /** Calmest day: lowest peak level, earliest on a tie. */
  best: OutlookDay;
  /** Roughest day: highest peak level, earliest on a tie. */
  worst: OutlookDay;
  /** True when every day has the same peak level, so "best" says nothing. */
  flat: boolean;
}

/** Best and worst day of a forecast. Null when there are no days. */
export function outlook(days: OutlookDay[]): Outlook | null {
  if (days.length === 0) return null;
  let best = days[0];
  let worst = days[0];
  for (const d of days) {
    if (d.peakLevel < best.peakLevel) best = d;
    if (d.peakLevel > worst.peakLevel) worst = d;
  }
  return { best, worst, flat: best.peakLevel === worst.peakLevel };
}

export interface SchoolToday {
  id: string;
  name: string;
  /** Today's peak level, or null while loading or when the forecast failed. */
  level: number | null;
}

export interface FleetSummary {
  /** Number of schools at each level 0..4. */
  counts: [number, number, number, number, number];
  /** Schools with no level yet. */
  unknown: number;
  /** Highest-risk school (first listed on a tie); null when none has a level. */
  worst: SchoolToday | null;
  /** Schools at "high" (2) or above. */
  needAction: number;
}

/** Roll today's levels for all saved schools into counts and the worst school. */
export function summarizeFleet(schools: SchoolToday[]): FleetSummary {
  const counts: FleetSummary["counts"] = [0, 0, 0, 0, 0];
  let unknown = 0;
  let worst: SchoolToday | null = null;
  for (const s of schools) {
    if (s.level == null || !Number.isInteger(s.level) || s.level < 0 || s.level > 4) {
      unknown++;
      continue;
    }
    counts[s.level as RiskLevel]++;
    if (!worst || s.level > (worst.level as number)) worst = s;
  }
  return { counts, unknown, worst, needAction: counts[2] + counts[3] + counts[4] };
}
