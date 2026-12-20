import { fromMin, toMin } from "@/lib/heat/recommend";
import type { HourAssessment, RiskLevel } from "@/lib/heat/types";

/** The few fields a slot check needs; small enough to send to the browser. */
export type SlotHour = Pick<HourAssessment, "hour" | "level" | "wbgtSunC" | "aqi">;

export interface SlotResult {
  start: string;
  end: string;
  /** Highest risk level of any hour the slot touches. */
  level: RiskLevel;
  /** Hottest estimated outdoor (sun) WBGT in the slot, in degrees C. */
  wbgtSunC: number;
  /** Highest air quality index in the slot, or null when there is no data. */
  aqi: number | null;
  /** True when the slot has no hourly data at all, so nothing can be said about it. */
  noData: boolean;
}

/** Hours that a slot from start to end (minutes since midnight) touches. */
function hoursIn(hours: SlotHour[], startMin: number, endMin: number): SlotHour[] {
  return hours.filter((h) => h.hour * 60 < endMin && (h.hour + 1) * 60 > startMin);
}

/** What happens if the class goes outside from `start` for `minutes` minutes. */
export function assessSlot(hours: SlotHour[], start: string, minutes: number): SlotResult {
  const s = toMin(start);
  const e = Math.min(s + Math.max(5, minutes), 24 * 60);
  const hit = hoursIn(hours, s, e);
  if (hit.length === 0) return { start, end: fromMin(e), level: 0, wbgtSunC: 0, aqi: null, noData: true };
  const aqis = hit.map((h) => h.aqi).filter((a): a is number => a != null);
  return {
    start,
    end: fromMin(e),
    level: Math.max(...hit.map((h) => h.level)) as RiskLevel,
    wbgtSunC: Math.max(...hit.map((h) => h.wbgtSunC)),
    aqi: aqis.length ? Math.max(...aqis) : null,
    noData: false,
  };
}

/**
 * The best same-length slot between `from` and `to` (the school day), on a 30 minute grid:
 * lowest risk first, then lowest outdoor WBGT, then earliest. Null when no slot fits.
 */
export function bestSlot(hours: SlotHour[], from: string, to: string, minutes: number): SlotResult | null {
  const lo = toMin(from);
  const hi = toMin(to);
  const len = Math.max(5, minutes);
  let best: SlotResult | null = null;
  for (let t = lo; t + len <= hi; t += 30) {
    const r = assessSlot(hours, fromMin(t), len);
    if (r.noData) continue;
    if (!best || r.level < best.level || (r.level === best.level && r.wbgtSunC < best.wbgtSunC - 0.05)) best = r;
  }
  return best;
}
