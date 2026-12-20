import { groupByDate } from "@/lib/data/openmeteo";
import { planDay, type DayPlan } from "@/lib/heat/recommend";
import { assessHours } from "@/lib/heat/risk";
import { getPack } from "@/lib/heat/rules";
import type { HourAssessment, HourlyPoint, SchoolProfile } from "@/lib/heat/types";

export interface DayResult {
  date: string;
  plan: DayPlan;
  hours: HourAssessment[];
}

/** Pure: hourly points for one or more dates in, one plan per date out. */
export function plansFromPoints(
  school: SchoolProfile,
  points: HourlyPoint[],
  countryCode?: string,
): DayResult[] {
  const pack = getPack(countryCode);
  return [...groupByDate(points)]
    .filter(([, pts]) => pts.length >= 20) // skip partial days (e.g. the cut-off end of an archive range)
    .map(([date, pts]) => {
      const hours = assessHours(pts, pack);
      return { date, hours, plan: planDay(school, hours, pack) };
    });
}
