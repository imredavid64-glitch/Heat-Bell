import { toMin } from "@/lib/heat/recommend";
import type { RiskLevel, SchoolProfile } from "@/lib/heat/types";
import { assessSlot, bestSlot, type SlotHour, type SlotResult } from "@/lib/whatif";

/** Used when a school has no outdoor periods of its own, so the planner still says when to go out. */
export const DEFAULT_SLOTS = [
  { name: "PE", minutes: 45, vigorous: true },
  { name: "Recess", minutes: 20, vigorous: false },
] as const;

export interface PlanSlot {
  name: string;
  vigorous: boolean;
  minutes: number;
  /** The slot as timetabled. Null when the school has no outdoor period of this kind (a suggestion only). */
  scheduled: SlotResult | null;
  /** Lowest-risk slot of the same length inside the school day. */
  best: SlotResult | null;
  /** True when moving would lower the risk level or the outdoor WBGT noticeably. */
  move: boolean;
}

export interface WeekDay {
  date: string;
  peakLevel: RiskLevel;
  slots: PlanSlot[];
}

export interface WeekInput {
  date: string;
  peakLevel: RiskLevel;
  hours: SlotHour[];
}

const minutesOf = (p: { start: string; end: string }) => Math.max(5, toMin(p.end) - toMin(p.start));

/** The slots a planner should cover: the school's own outdoor periods, or the defaults when it has none. */
export function plannerSlots(school: SchoolProfile) {
  if (school.outdoorPeriods.length > 0) {
    return school.outdoorPeriods.map((p) => ({ name: p.name, minutes: minutesOf(p), vigorous: p.vigorous, start: p.start }));
  }
  return DEFAULT_SLOTS.map((s) => ({ ...s, start: undefined as string | undefined }));
}

/**
 * Per day, per outdoor slot: how the timetabled slot rates and where the best slot of the same length is.
 * Pure: it reuses the same slot assessment as the what-if checker, so the numbers match the school page.
 */
export function weekPlan(school: SchoolProfile, days: WeekInput[]): WeekDay[] {
  const slots = plannerSlots(school);
  return days.map((d) => ({
    date: d.date,
    peakLevel: d.peakLevel,
    slots: slots.map((s) => {
      const scheduled = s.start ? assessSlot(d.hours, s.start, s.minutes) : null;
      const best = bestSlot(d.hours, school.start, school.end, s.minutes);
      const move =
        !!best &&
        (!scheduled ||
          scheduled.noData ||
          best.level < scheduled.level ||
          (best.level === scheduled.level && best.wbgtSunC < scheduled.wbgtSunC - 1));
      return { name: s.name, vigorous: s.vigorous, minutes: s.minutes, scheduled: scheduled && !scheduled.noData ? scheduled : null, best, move };
    }),
  }));
}
