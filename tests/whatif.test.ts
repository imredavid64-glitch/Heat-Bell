import { describe, expect, it } from "vitest";
import { assessHours } from "@/lib/heat/risk";
import { getPack } from "@/lib/heat/rules";
import { assessSlot, bestSlot } from "@/lib/whatif";
import { syntheticDay } from "./helpers";

const hours = assessHours(syntheticDay({ minC: 24, maxC: 40, rh: 60 }), getPack());

describe("assessSlot", () => {
  it("takes the worst hour the slot touches", () => {
    const morning = assessSlot(hours, "08:00", 30);
    const afternoon = assessSlot(hours, "14:00", 30);
    expect(afternoon.wbgtSunC).toBeGreaterThan(morning.wbgtSunC);
    expect(afternoon.level).toBeGreaterThanOrEqual(morning.level);
  });

  it("a slot that crosses an hour includes both hours", () => {
    const r = assessSlot(hours, "13:45", 30);
    const both = Math.max(hours[13].wbgtSunC, hours[14].wbgtSunC);
    expect(r.wbgtSunC).toBeCloseTo(both, 6);
    expect(r.end).toBe("14:15");
  });

  it("reports no data instead of inventing a level", () => {
    expect(assessSlot([], "10:00", 30).noData).toBe(true);
  });
});

describe("bestSlot", () => {
  it("picks a morning slot on a day that peaks in the afternoon", () => {
    const b = bestSlot(hours, "08:00", "14:00", 60);
    expect(b).not.toBeNull();
    expect(Number(b!.start.slice(0, 2))).toBeLessThan(11);
    const worst = assessSlot(hours, "13:00", 60);
    expect(b!.wbgtSunC).toBeLessThanOrEqual(worst.wbgtSunC);
  });

  it("returns null when the slot is longer than the school day", () => {
    expect(bestSlot(hours, "08:00", "09:00", 120)).toBeNull();
  });
});
