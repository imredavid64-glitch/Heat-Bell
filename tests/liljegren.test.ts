import { describe, expect, it } from "vitest";
import { thermalConductivity, viscosity, wbgtLiljegren, windAt2m } from "@/lib/heat/liljegren";
import { cosZenith, directFraction, localToUtcMs } from "@/lib/heat/solar";

// Golden values: ECMWF thermofeel (Apache-2.0) `liljegren.wbgt` / `wind_speed_2m`, same inputs, p = 1013.25 hPa.
// [tempC, rh%, wind10 m/s, ghi W/m2, fdir, cosZ, wind2m, wbgtC]
const GOLDEN: [number, number, number, number, number, number, number, number][] = [
  [34, 50, 2.0, 900, 0.75, 0.9, 1.571, 32.9101],
  [34, 50, 2.0, 0, 0.0, 0.0, 1.2341, 27.7433],
  [38, 30, 1.0, 950, 0.8, 0.95, 0.7855, 34.5931],
  [32, 80, 1.5, 700, 0.6, 0.7, 1.1783, 34.9405],
  [28, 70, 4.0, 400, 0.4, 0.45, 2.8991, 27.3937],
  [40, 20, 5.0, 1000, 0.85, 0.98, 3.6239, 30.7317],
];

describe("Liljegren WBGT against the thermofeel reference", () => {
  for (const [t, rh, w10, ghi, fd, cza, w2, ref] of GOLDEN) {
    it(`${t} C / ${rh}% / ${ghi} W/m2 matches ${ref}`, () => {
      const wind2m = windAt2m(w10, cza, ghi);
      expect(wind2m).toBeCloseTo(w2, 3);
      const got = wbgtLiljegren({ tempC: t, rh, wind2mMs: wind2m, solarWm2: ghi, directFraction: fd, cosZenith: cza });
      expect(Math.abs(got - ref)).toBeLessThan(0.05);
    });
  }
});

describe("Liljegren physical behaviour", () => {
  const base = { tempC: 33, rh: 55, wind2mMs: 1.5, solarWm2: 800, directFraction: 0.7, cosZenith: 0.85 };
  it("air properties at 300 K", () => {
    expect(viscosity(300)).toBeCloseTo(1.85e-5, 6);
    expect(thermalConductivity(300)).toBeCloseTo(0.0251, 3);
  });
  it("sun adds heat relative to the same hour in shade", () => {
    const shade = wbgtLiljegren({ ...base, solarWm2: 0, directFraction: 0 });
    expect(wbgtLiljegren(base)).toBeGreaterThan(shade + 1);
  });
  it("rises with temperature, humidity and radiation; falls with wind", () => {
    const w = wbgtLiljegren(base);
    expect(wbgtLiljegren({ ...base, tempC: 36 })).toBeGreaterThan(w);
    expect(wbgtLiljegren({ ...base, rh: 80 })).toBeGreaterThan(w);
    expect(wbgtLiljegren({ ...base, solarWm2: 950 })).toBeGreaterThan(w);
    expect(wbgtLiljegren({ ...base, wind2mMs: 4 })).toBeLessThan(w);
  });
  it("converges across a realistic grid", () => {
    for (const t of [-5, 5, 15, 25, 35, 45])
      for (const rh of [10, 50, 95])
        for (const s of [0, 300, 1000])
          expect(Number.isFinite(wbgtLiljegren({ tempC: t, rh, wind2mMs: 1, solarWm2: s, directFraction: 0.6, cosZenith: s ? 0.8 : 0 }))).toBe(true);
  });
  it("floors very light wind", () => {
    expect(windAt2m(0, 0.8, 500)).toBeCloseTo(0.13, 5);
  });
});

describe("solar geometry", () => {
  it("sun is near the zenith at the equator on the March equinox solar noon", () => {
    expect(cosZenith(0, 0, Date.UTC(2026, 2, 20, 12, 0))).toBeGreaterThan(0.99);
  });
  it("sun is down at local midnight", () => {
    expect(cosZenith(23.81, 90.41, localToUtcMs("2024-04-15T00:00", 6 * 3600))).toBeLessThan(0);
  });
  it("Dhaka in mid-April is almost overhead at midday", () => {
    expect(cosZenith(23.81, 90.41, localToUtcMs("2024-04-15T12:00", 6 * 3600))).toBeGreaterThan(0.95);
  });
  it("converts local time with an offset", () => {
    expect(localToUtcMs("2024-04-15T12:00", 6 * 3600)).toBe(Date.UTC(2024, 3, 15, 6, 0));
  });
  it("direct fraction is high under clear sky, low under cloud, zero at night", () => {
    const t = Date.UTC(2024, 3, 15, 6, 0);
    expect(directFraction(950, 0.97, t)).toBeGreaterThan(0.6);
    expect(directFraction(150, 0.97, t)).toBeLessThan(0.1);
    expect(directFraction(0, -0.2, t)).toBe(0);
  });
});
