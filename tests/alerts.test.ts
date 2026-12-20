import { describe, expect, it } from "vitest";
import { planDay, type ActionCode } from "@/lib/heat/recommend";
import { assessHours } from "@/lib/heat/risk";
import { getPack } from "@/lib/heat/rules";
import { LANGS, alertToText, renderAction, renderAlert, renderHeadline } from "@/lib/i18n/alerts";
import { SCHOOL, syntheticDay } from "./helpers";

const pack = getPack();
const hotPlan = planDay(SCHOOL, assessHours(syntheticDay({ minC: 28, maxC: 40, rh: 45 }), pack), pack);
const extremePlan = planDay(SCHOOL, assessHours(syntheticDay({ minC: 30, maxC: 43, rh: 40 }), pack), pack);

describe("alerts", () => {
  it("every language has a template for every action code", () => {
    const codes: ActionCode[] = [
      "hydration_breaks",
      "shade_short",
      "sensitive_indoors",
      "move_period",
      "hold_indoors",
      "shorten_day",
      "consider_closure",
    ];
    for (const lang of LANGS) {
      for (const code of codes) {
        const out = renderAction({ code, severity: 2, period: "PE", params: { from: "10:00", to: "08:00", newEnd: "12:00", hour: "13:00" }, why: "x" }, lang);
        expect(out.length, `${lang}/${code}`).toBeGreaterThan(8);
        expect(out, `${lang}/${code}`).not.toContain("undefined");
      }
    }
  });

  it("numbers and times survive translation unchanged", () => {
    const move = hotPlan.actions.find((a) => a.code === "move_period")!;
    for (const lang of LANGS) {
      const text = renderAction(move, lang);
      expect(text).toContain(String(move.params.from));
      expect(text).toContain(String(move.params.to));
    }
  });

  it("uses the closure headline when closure is recommended", () => {
    expect(renderHeadline(extremePlan, "en")).toMatch(/closing/);
    expect(renderHeadline(extremePlan, "bn")).not.toBe(renderHeadline(extremePlan, "en"));
  });

  it("renders a plain-text notice with school and date", () => {
    const text = alertToText(hotPlan, "es", "Escuela Prueba");
    expect(text.startsWith("Escuela Prueba, 2027-04-28")).toBe(true);
    expect(renderAlert(hotPlan, "es").lines.length).toBe(hotPlan.actions.length);
  });
});
