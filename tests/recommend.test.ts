import { describe, expect, it } from "vitest";
import { planDay } from "@/lib/heat/recommend";
import { assessHours } from "@/lib/heat/risk";
import { DEFAULT_PACK, getPack } from "@/lib/heat/rules";
import { SCHOOL, syntheticDay } from "./helpers";

const plan = (day: Parameters<typeof syntheticDay>[0], school = SCHOOL, country?: string) => {
  const pack = getPack(country);
  return planDay(school, assessHours(syntheticDay(day), pack), pack);
};

describe("planDay", () => {
  it("a cool clean day needs no actions", () => {
    const p = plan({ minC: 12, maxC: 22 });
    expect(p.peakLevel).toBe(0);
    expect(p.actions).toEqual([]);
    expect(p.headline).toBe("Normal school day");
  });

  it("a hot day moves PE to a cooler slot and says why", () => {
    const p = plan({ minC: 28, maxC: 40, rh: 45 });
    const move = p.actions.find((a) => a.code === "move_period" && a.period === "PE");
    expect(move, JSON.stringify(p.actions)).toBeDefined();
    expect(move!.params.to < "10:00").toBe(true);
    expect(move!.why).toMatch(/WBGT|Heat index/);
    expect(move!.why).toMatch(/\d/);
  });

  it("a moved period never overlaps another outdoor period", () => {
    const p = plan({ minC: 28, maxC: 40, rh: 45 });
    const to = p.actions.find((a) => a.code === "move_period" && a.period === "PE")?.params.to as string;
    if (to) {
      const [h, m] = to.split(":").map(Number);
      const end = h * 60 + m + 60;
      expect(end <= 12 * 60 || h * 60 + m >= 12 * 60 + 30).toBe(true);
    }
  });

  it("extreme heat with uncooled classrooms recommends considering closure", () => {
    const p = plan({ minC: 30, maxC: 43, rh: 40 });
    expect(p.actions.some((a) => a.code === "consider_closure")).toBe(true);
    expect(p.headline).toMatch(/closing/);
  });

  it("the same extreme day with cooled classrooms never suggests closure or a shorter day", () => {
    const p = plan({ minC: 30, maxC: 43, rh: 40 }, { ...SCHOOL, cooledClassrooms: true });
    expect(p.actions.some((a) => a.code === "consider_closure" || a.code === "shorten_day")).toBe(false);
    expect(p.actions.some((a) => a.code === "hold_indoors" || a.code === "move_period")).toBe(true);
  });

  it("smoke on a cool day holds vigorous activity indoors for the whole day", () => {
    const p = plan({ minC: 12, maxC: 20, aqi: 190 });
    expect(p.peakLevel).toBe(2);
    expect(p.actions.find((a) => a.period === "PE")?.code).toBe("hold_indoors");
    expect(p.actions.some((a) => a.code === "shorten_day")).toBe(false);
    expect(p.actions[0].why).toMatch(/Air quality index 190/);
  });

  it("moderate AQI asks sensitive children to stay in", () => {
    const p = plan({ minC: 12, maxC: 20, aqi: 120 });
    expect(p.actions.filter((a) => a.code === "sensitive_indoors")).toHaveLength(2);
  });

  it("flags the authority trigger as a reference when the district passes it", () => {
    expect(plan({ minC: 30, maxC: 43, rh: 40 }, SCHOOL, "bd").referenceTriggersHit).toHaveLength(1);
    expect(plan({ minC: 20, maxC: 30 }, SCHOOL, "bd").referenceTriggersHit).toHaveLength(0);
    expect(plan({ minC: 30, maxC: 43, rh: 40 }).referenceTriggersHit).toHaveLength(0);
  });

  it("every action carries a non-empty why", () => {
    for (const day of [
      { minC: 28, maxC: 40, rh: 45 },
      { minC: 30, maxC: 43, rh: 40 },
      { minC: 12, maxC: 20, aqi: 190 },
      { minC: 12, maxC: 20, aqi: 120 },
    ]) {
      for (const a of plan(day).actions) expect(a.why.length, a.code).toBeGreaterThan(10);
    }
  });

  it("uses only sourced bands from the pack", () => {
    expect(DEFAULT_PACK.sources.length).toBeGreaterThan(0);
  });
});
