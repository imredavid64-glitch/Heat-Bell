import { describe, expect, it } from "vitest";
import {
  cToF,
  fToC,
  heatIndexC,
  wbgtShadeC,
  wbgtSunC,
  wetBulbC,
} from "@/lib/heat/physics";

describe("heat index (NWS table values, +-1 F)", () => {
  const cases: [number, number, number][] = [
    [90, 50, 95],
    [90, 70, 106],
    [100, 40, 109],
    [96, 60, 117],
  ];
  it.each(cases)("%i F at %i %% RH is about %i F", (f, rh, expected) => {
    expect(Math.abs(cToF(heatIndexC(fToC(f), rh)) - expected)).toBeLessThanOrEqual(1);
  });

  it("is roughly the air temperature in mild weather", () => {
    expect(Math.abs(heatIndexC(20, 50) - 20)).toBeLessThan(1);
  });
});

describe("wet bulb (psychrometer equation)", () => {
  it("matches psychrometric chart values within 0.3 C", () => {
    expect(Math.abs(wetBulbC(30, 70) - 25.6)).toBeLessThan(0.3);
    expect(Math.abs(wetBulbC(40, 40) - 27.9)).toBeLessThan(0.3);
    expect(Math.abs(wetBulbC(20, 50) - 13.8)).toBeLessThan(0.3);
  });

  it("never exceeds air temperature", () => {
    for (const rh of [10, 50, 90, 100]) expect(wetBulbC(30, rh)).toBeLessThanOrEqual(30.2);
  });
});

describe("WBGT estimates", () => {
  it("shade WBGT sits between wet bulb and air temperature", () => {
    const w = wbgtShadeC(35, 60);
    expect(w).toBeGreaterThan(wetBulbC(35, 60));
    expect(w).toBeLessThan(35);
  });

  it("sun adds to shade WBGT, more in calm air, nothing at night", () => {
    const shade = wbgtShadeC(34, 50);
    expect(wbgtSunC(34, 50, 0, 1)).toBeCloseTo(shade, 6);
    const calm = wbgtSunC(34, 50, 900, 1);
    const windy = wbgtSunC(34, 50, 900, 8);
    expect(calm).toBeGreaterThan(windy);
    expect(windy).toBeGreaterThan(shade);
  });

  it("caps the sun term above full radiation", () => {
    expect(wbgtSunC(34, 50, 5000, 1)).toBeCloseTo(wbgtSunC(34, 50, 1000, 1), 6);
  });
});
