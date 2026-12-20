import { describe, expect, it } from "vitest";
import { assessHour, levelFor, worstDriver } from "@/lib/heat/risk";
import { DEFAULT_PACK, getPack } from "@/lib/heat/rules";
import { fToC } from "@/lib/heat/physics";

describe("levelFor", () => {
  it("counts the bands reached", () => {
    expect(levelFor(80, [82, 87, 89.1])).toBe(0);
    expect(levelFor(82, [82, 87, 89.1])).toBe(1);
    expect(levelFor(88, [82, 87, 89.1])).toBe(2);
    expect(levelFor(95, [82, 87, 89.1])).toBe(3);
  });
});

describe("rule packs", () => {
  it("default WBGT bands are the Texas Fahrenheit values", () => {
    expect(DEFAULT_PACK.wbgtBandsC[0]).toBeCloseTo(fToC(82), 6);
    expect(DEFAULT_PACK.wbgtBandsC[2]).toBeCloseTo(fToC(89.1), 6);
  });

  it("falls back to the default and finds Bangladesh case-insensitively", () => {
    expect(getPack("XX")).toBe(DEFAULT_PACK);
    expect(getPack(undefined)).toBe(DEFAULT_PACK);
    expect(getPack("BD").referenceTriggers[0].tempC).toBe(42);
  });
});

describe("assessHour", () => {
  const hour = (tempC: number, rh: number, solar = 800, aqi: number | null = null) =>
    assessHour({ time: "2027-04-28T13:00", tempC, rh, windMs: 2, solarWm2: solar, aqi }, DEFAULT_PACK);

  it("a mild afternoon is level 0", () => {
    expect(hour(22, 50).level).toBe(0);
  });

  it("Dhaka-like 40 C / 40 % midday sun is level 3", () => {
    const a = hour(40, 40);
    expect(a.level).toBe(3);
    expect(worstDriver(a)).not.toBeNull();
  });

  it("sun pushes outdoor level above the indoor level", () => {
    const a = hour(36, 50);
    expect(a.level).toBeGreaterThan(a.indoorHeatLevel);
  });

  it("air quality sets the level on a cool smoggy day", () => {
    const a = hour(18, 50, 300, 180);
    expect(a.heatLevel).toBe(0);
    expect(a.aqiLevel).toBe(2);
    expect(a.level).toBe(2);
    expect(worstDriver(a)?.kind).toBe("aqi");
  });

  it("missing AQI is ignored, not treated as clean or dirty", () => {
    expect(hour(22, 50, 800, null).aqiLevel).toBe(0);
    expect(hour(22, 50, 800, null).aqi).toBeNull();
  });

  it("AQI 301+ is extreme", () => {
    expect(hour(20, 50, 300, 320).level).toBe(4);
  });
});
