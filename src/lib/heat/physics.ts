// Pure heat-stress physics. No I/O. Temperatures in C unless the name says F.

export const cToF = (c: number) => (c * 9) / 5 + 32;
export const fToC = (f: number) => ((f - 32) * 5) / 9;

/**
 * NWS heat index (Rothfusz regression with the NWS low/high-humidity adjustments and the
 * simple formula below 80 F). Input and output in C. Valid as a heat measure in shade.
 */
export function heatIndexC(tempC: number, rh: number): number {
  const T = cToF(tempC);
  const R = Math.min(100, Math.max(0, rh));
  const simple = 0.5 * (T + 61.0 + (T - 68.0) * 1.2 + R * 0.094);
  if ((simple + T) / 2 < 80) return fToC(simple);

  let hi =
    -42.379 +
    2.04901523 * T +
    10.14333127 * R -
    0.22475541 * T * R -
    0.00683783 * T * T -
    0.05481717 * R * R +
    0.00122874 * T * T * R +
    0.00085282 * T * R * R -
    0.00000199 * T * T * R * R;
  if (R < 13 && T >= 80 && T <= 112) {
    hi -= ((13 - R) / 4) * Math.sqrt((17 - Math.abs(T - 95)) / 17);
  } else if (R > 85 && T >= 80 && T <= 87) {
    hi += ((R - 85) / 10) * ((87 - T) / 5);
  }
  return fToC(hi);
}

/** Saturation vapour pressure over water in hPa (Magnus form, Alduchov and Eskridge 1996). */
const satVapourHpa = (c: number) => 6.112 * Math.exp((17.62 * c) / (243.12 + c));

/** Psychrometer constant per K, at sea-level pressure unless a pressure in hPa is given. */
const PSYCHROMETER = 6.62e-4;

/**
 * Psychrometric wet-bulb temperature (C) from air temperature (C) and RH (%), solved from the
 * psychrometer equation e = es(Tw) - 6.62e-4 * P * (T - Tw) by bisection. Sea-level pressure by
 * default. This replaced the Stull (2011) fit, which overshoots by about 1 C at 40 C / 40 %.
 * RH is clamped to 5..99 % so a dry or saturated reading cannot produce nonsense.
 */
export function wetBulbC(tempC: number, rh: number, pressureHpa = 1013.25): number {
  const e = (Math.min(99, Math.max(5, rh)) / 100) * satVapourHpa(tempC);
  let lo = tempC - 40;
  let hi = tempC;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    const f = satVapourHpa(mid) - PSYCHROMETER * pressureHpa * (tempC - mid) - e;
    if (f > 0) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Shade WBGT estimate = 0.7 * Tw + 0.3 * Ta (globe temperature taken as air temperature,
 * the indoor/shade form of WBGT). No sun term, so it understates in direct sunlight, and it
 * uses the psychrometric rather than natural wet bulb, so it can understate in still air.
 */
export function wbgtShadeC(tempC: number, rh: number): number {
  return 0.7 * wetBulbC(tempC, rh) + 0.3 * tempC;
}

/** Judgement constants for the FALLBACK sun adjustment. NOT from a paper; used only when Liljegren cannot run. */
export const SUN_MAX_C = 3.0; // WBGT rise in full midday sun in calm air
export const SUN_FULL_WM2 = 1000;
export const SUN_WIND_DAMPING = 0.15; // per m/s above 1 m/s

/**
 * FALLBACK outdoor-in-sun WBGT estimate (the main path is liljegren.ts) = shade WBGT + a heuristic solar term that grows with
 * shortwave radiation and shrinks with wind. This is an ESTIMATE; the UI must say so.
 */
export function wbgtSunC(tempC: number, rh: number, solarWm2: number, windMs: number): number {
  const shade = wbgtShadeC(tempC, rh);
  const sun = Math.min(Math.max(solarWm2, 0), SUN_FULL_WM2) / SUN_FULL_WM2;
  const windFactor = 1 / (1 + SUN_WIND_DAMPING * Math.max(0, windMs - 1));
  return shade + SUN_MAX_C * sun * windFactor;
}
