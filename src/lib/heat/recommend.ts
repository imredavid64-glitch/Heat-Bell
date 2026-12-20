import { worstDriver } from "./risk";
import type { ReferenceTrigger, RulePack } from "./rules/types";
import {
  LEVEL_NAMES,
  type Driver,
  type HourAssessment,
  type OutdoorPeriod,
  type RiskLevel,
  type SchoolProfile,
} from "./types";

export type ActionCode =
  | "hydration_breaks" // level 1 heat: water and shade breaks
  | "shade_short" // non-vigorous outdoor time at level 2: shade, keep short
  | "sensitive_indoors" // AQI 101-150: sensitive children stay inside
  | "move_period" // outdoor period has a safer slot the same day
  | "hold_indoors" // no safe slot: do it indoors or skip it
  | "shorten_day" // classrooms without cooling become unsafe before dismissal
  | "consider_closure"; // classrooms without cooling unsafe for the school day

export interface Action {
  code: ActionCode;
  severity: RiskLevel;
  period?: string;
  /** Machine-readable values for translation, e.g. { from: "10:30", to: "08:00" }. */
  params: Record<string, string | number>;
  /** English justification quoting the numbers that triggered the action. */
  why: string;
}

export interface DayPlan {
  school: string;
  date: string;
  /** Worst hour inside school time (outdoor conditions, heat and air quality). */
  peakLevel: RiskLevel;
  peak: HourAssessment | null;
  actions: Action[];
  headline: string;
  referenceTriggersHit: ReferenceTrigger[];
}

export const toMin = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
export const fromMin = (min: number): string =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

const overlapsHour = (hour: number, startMin: number, endMin: number) =>
  hour * 60 < endMin && (hour + 1) * 60 > startMin;

function hoursIn(hours: HourAssessment[], startMin: number, endMin: number) {
  return hours.filter((h) => overlapsHour(h.hour, startMin, endMin));
}

function worstHour(
  hours: HourAssessment[],
  pick: (h: HourAssessment) => RiskLevel,
): HourAssessment | null {
  let best: HourAssessment | null = null;
  for (const h of hours) if (!best || pick(h) > pick(best)) best = h;
  return best;
}

const LABEL: Record<Driver["kind"], string> = {
  wbgt: "Estimated outdoor WBGT",
  heat_index: "Heat index",
  aqi: "Air quality index",
};

export function describeDriver(d: Driver, hour: number): string {
  const value = d.kind === "aqi" ? Math.round(d.value) : d.value.toFixed(1);
  const threshold = d.threshold === undefined ? "" : ` (limit ${d.kind === "aqi" ? d.threshold : d.threshold.toFixed(1)})`;
  return `${LABEL[d.kind]} ${value}${d.unit ? " " + d.unit : ""} at ${fromMin(hour * 60)} is ${LEVEL_NAMES[d.level]}${threshold}`;
}

const allowedLevel = (p: OutdoorPeriod): RiskLevel => (p.vigorous ? 1 : 2);

function periodLevel(hours: HourAssessment[], p: OutdoorPeriod, start = toMin(p.start), end = toMin(p.end)) {
  const inside = hoursIn(hours, start, end);
  const worst = worstHour(inside, (h) => h.level);
  return { level: (worst?.level ?? 0) as RiskLevel, worst };
}

function findSlot(
  hours: HourAssessment[],
  p: OutdoorPeriod,
  school: SchoolProfile,
  occupied: Map<string, [number, number]>,
): number | null {
  const dur = toMin(p.end) - toMin(p.start);
  const original = toMin(p.start);
  const first = toMin(school.start);
  const last = toMin(school.end) - dur;
  const clash = (s: number) =>
    [...occupied].some(([name, [a, b]]) => name !== p.name && s < b && s + dur > a);

  let best: number | null = null;
  for (let s = first; s <= last; s += 15) {
    if (clash(s)) continue;
    if (periodLevel(hours, p, s, s + dur).level > allowedLevel(p)) continue;
    if (
      best === null ||
      Math.abs(s - original) < Math.abs(best - original) ||
      (Math.abs(s - original) === Math.abs(best - original) && s < best)
    ) {
      best = s;
    }
  }
  return best;
}

const MIN_DAY_MIN = 180;

/** `hours` must be the hourly assessments of ONE school date, in local time. */
export function planDay(school: SchoolProfile, hours: HourAssessment[], pack: RulePack): DayPlan {
  const date = hours[0]?.time.slice(0, 10) ?? "";
  const startMin = toMin(school.start);
  const endMin = toMin(school.end);
  const inSchool = hoursIn(hours, startMin, endMin);
  const peak = worstHour(inSchool, (h) => h.level);
  const peakLevel = (peak?.level ?? 0) as RiskLevel;
  const actions: Action[] = [];

  // 1. Outdoor periods
  const occupied = new Map(
    school.outdoorPeriods.map((p): [string, [number, number]] => [p.name, [toMin(p.start), toMin(p.end)]]),
  );
  for (const p of school.outdoorPeriods) {
    const { level, worst } = periodLevel(hours, p);
    const d = worst ? worstDriver(worst) : null;
    const why = d && worst ? describeDriver(d, worst.hour) : "";
    const limit = allowedLevel(p);

    if (level > limit) {
      const slot = findSlot(hours, p, school, occupied);
      if (slot !== null) {
        const dur = toMin(p.end) - toMin(p.start);
        occupied.set(p.name, [slot, slot + dur]);
        actions.push({
          code: "move_period",
          severity: level,
          period: p.name,
          params: { from: p.start, to: fromMin(slot) },
          why,
        });
      } else {
        actions.push({ code: "hold_indoors", severity: level, period: p.name, params: {}, why });
      }
    } else if (level === 1 && worst && worst.heatLevel >= 1) {
      actions.push({ code: "hydration_breaks", severity: 1, period: p.name, params: {}, why });
    } else if (level === 2 && !p.vigorous) {
      actions.push({ code: "shade_short", severity: 2, period: p.name, params: {}, why });
    }

    const sens = worstHour(hoursIn(hours, toMin(p.start), toMin(p.end)), (h) => h.aqiLevel);
    if (sens && sens.aqiLevel === 1) {
      const aq = sens.drivers.find((x) => x.kind === "aqi");
      actions.push({
        code: "sensitive_indoors",
        severity: 1,
        period: p.name,
        params: {},
        why: aq ? describeDriver(aq, sens.hour) : "",
      });
    }
  }

  // 2. Classrooms without real cooling
  if (!school.cooledClassrooms) {
    const indoorWorst = worstHour(inSchool, (h) => h.indoorHeatLevel);
    const indoorPeak = (indoorWorst?.indoorHeatLevel ?? 0) as RiskLevel;
    if (indoorWorst && indoorPeak >= 3) {
      actions.push({
        code: "consider_closure",
        severity: 3,
        params: { hour: fromMin(indoorWorst.hour * 60) },
        why: `Shade WBGT ${indoorWorst.wbgtShadeC.toFixed(1)} °C and heat index ${indoorWorst.heatIndexC.toFixed(1)} °C at ${fromMin(indoorWorst.hour * 60)} are severe even indoors, and classrooms have no cooling`,
      });
    } else if (indoorWorst && indoorPeak === 2) {
      const firstBad = inSchool.find((h) => h.indoorHeatLevel >= 2);
      const newEnd = Math.max(startMin + MIN_DAY_MIN, (firstBad?.hour ?? 0) * 60);
      if (firstBad && newEnd < endMin) {
        actions.push({
          code: "shorten_day",
          severity: 2,
          params: { newEnd: fromMin(newEnd), from: school.end },
          why: `Indoor heat reaches high (shade WBGT ${indoorWorst.wbgtShadeC.toFixed(1)} °C at ${fromMin(indoorWorst.hour * 60)}) and classrooms have no cooling`,
        });
      }
    }
  }

  // 3. Authority triggers kept as a reference line
  const maxTemp = Math.max(...inSchool.map((h) => h.tempC), -Infinity);
  const referenceTriggersHit = pack.referenceTriggers.filter((t) => maxTemp >= t.tempC);

  actions.sort((a, b) => b.severity - a.severity);
  return {
    school: school.name,
    date,
    peakLevel,
    peak,
    actions,
    headline: headlineFor(peakLevel, actions),
    referenceTriggersHit,
  };
}

function headlineFor(level: RiskLevel, actions: Action[]): string {
  if (actions.some((a) => a.code === "consider_closure")) {
    return "Dangerous heat: consider closing or sending pupils home";
  }
  switch (level) {
    case 0:
      return "Normal school day";
    case 1:
      return "Caution: add water and shade breaks";
    case 2:
      return "High risk: no vigorous outdoor activity";
    case 3:
      return "Severe: keep everyone indoors";
    case 4:
      return "Extreme air pollution: keep everyone indoors";
  }
}
