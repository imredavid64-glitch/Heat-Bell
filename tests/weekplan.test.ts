import { describe, expect, it } from "vitest";
import { assessHours } from "@/lib/heat/risk";
import { getPack } from "@/lib/heat/rules";
import type { SchoolProfile } from "@/lib/heat/types";
import { DEFAULT_SLOTS, plannerSlots, weekPlan } from "@/lib/weekplan";
import { syntheticDay } from "./helpers";

const school: SchoolProfile = {
  name: "Test School",
  level: "secondary",
  start: "08:00",
  end: "15:00",
  cooledClassrooms: false,
  outdoorPeriods: [
    { name: "PE", start: "13:00", end: "14:00", vigorous: true },
    { name: "Recess", start: "10:30", end: "10:50", vigorous: false },
  ],
};

const day = (date: string, maxC: number) => {
  const hours = assessHours(syntheticDay({ minC: 24, maxC, rh: 60 }), getPack());
  return { date, peakLevel: 0 as const, hours };
};

describe("weekPlan", () => {
  it("one row per day and one slot per outdoor period, in timetable order", () => {
    const w = weekPlan(school, [day("2027-01-04", 38), day("2027-01-05", 30)]);
    expect(w).toHaveLength(2);
    expect(w[0].slots.map((s) => s.name)).toEqual(["PE", "Recess"]);
  });

  it("moves an afternoon PE lesson to the morning on a hot day", () => {
    const [d] = weekPlan(school, [day("2027-01-04", 40)]);
    const pe = d.slots[0];
    expect(pe.move).toBe(true);
    expect(Number(pe.best!.start.slice(0, 2))).toBeLessThan(11);
    expect(pe.best!.wbgtSunC).toBeLessThan(pe.scheduled!.wbgtSunC);
    expect(pe.minutes).toBe(60);
  });

  it("keeps the timetable when the scheduled slot is already the best", () => {
    const calm: SchoolProfile = { ...school, outdoorPeriods: [{ name: "PE", start: "08:00", end: "09:00", vigorous: true }] };
    const [d] = weekPlan(calm, [day("2027-01-04", 40)]);
    expect(d.slots[0].move).toBe(false);
  });

  it("never suggests a slot outside the school day", () => {
    const [d] = weekPlan(school, [day("2027-01-04", 40)]);
    for (const s of d.slots) {
      expect(s.best!.start >= school.start).toBe(true);
      expect(s.best!.end <= school.end).toBe(true);
    }
  });

  it("falls back to default PE and recess suggestions when the school has none", () => {
    const bare: SchoolProfile = { ...school, outdoorPeriods: [] };
    expect(plannerSlots(bare).map((s) => s.name)).toEqual(DEFAULT_SLOTS.map((s) => s.name));
    const [d] = weekPlan(bare, [day("2027-01-04", 36)]);
    expect(d.slots.every((s) => s.scheduled === null && s.best !== null)).toBe(true);
    expect(d.slots.every((s) => s.move)).toBe(true);
  });

  it("gives no best slot when the school day is shorter than the period", () => {
    const tiny: SchoolProfile = { ...school, start: "08:00", end: "08:30" };
    const [d] = weekPlan(tiny, [day("2027-01-04", 36)]);
    expect(d.slots[0].best).toBeNull();
    expect(d.slots[0].move).toBe(false);
  });
});
