/**
 * Wet-bulb globe temperature after Liljegren et al. (2008), "Modeling the Wet Bulb Globe
 * Temperature Using Standard Meteorological Measurements", J. Occup. Environ. Hyg. 5(10).
 * https://doi.org/10.1080/15459620802310770
 *
 * The natural wet-bulb sensor (a wetted wick) and the black globe are each solved from their
 * steady-state energy balance, then combined as the standard outdoor WBGT:
 *     WBGT = 0.7 * Tnwb + 0.2 * Tg + 0.1 * Ta
 *
 * Constants and property functions follow Liljegren's reference implementation as transcribed
 * in the Apache-2.0 ECMWF thermofeel package (and Kong & Huber 2022, doi:10.1029/2021EF002334).
 * This file is an independent TypeScript port, checked against known values in tests/liljegren.test.ts.
 * All temperatures inside are Kelvin; the public functions take and return degrees Celsius.
 */

const STEFANB = 5.6696e-8; // W m-2 K-4
const CP = 1003.5; // J kg-1 K-1, dry air
const M_AIR = 28.97; // g mol-1
const M_H2O = 18.015; // g mol-1
const R_GAS = 8314.34; // J kmol-1 K-1
const R_AIR = R_GAS / M_AIR;
const PR = CP / (CP + 1.25 * R_AIR); // Prandtl number
const RATIO = (CP * M_AIR) / M_H2O;
const EMIS_WICK = 0.95;
const ALB_WICK = 0.4;
const D_WICK = 0.007; // m
const L_WICK = 0.0254; // m
const EMIS_GLOBE = 0.95;
const ALB_GLOBE = 0.05;
const D_GLOBE = 0.0508; // m, standard 6-inch globe
const EMIS_SFC = 0.999;
const ALB_SFC = 0.45;
const CZA_MIN = 0.00873; // cos(89.5 deg): below this the sun is treated as down
const MIN_SPEED = 0.13; // m/s floor for the Reynolds number
const CONVERGENCE = 0.02; // K
const MAX_ITER = 500;
const K0 = 273.15;

/** Saturation vapour pressure over water, hPa (Buck 1981). */
export function esat(tk: number): number {
  return 1.004 * 6.1121 * Math.exp((17.502 * (tk - K0)) / (tk - 32.18));
}

function dewPoint(eHpa: number): number {
  const z = Math.log(eHpa / (6.1121 * 1.004));
  return K0 + (240.97 * z) / (17.502 - z);
}

/** Dynamic viscosity of air, kg m-1 s-1 (Bird, Stewart & Lightfoot). 300 K gives about 1.85e-5. */
export function viscosity(tk: number): number {
  const sigma = 3.617;
  const epsKappa = 97.0;
  const omega = ((tk / epsKappa - 2.9) / 0.4) * -0.034 + 1.048;
  return (2.6693e-6 * Math.sqrt(M_AIR * tk)) / (sigma * sigma * omega);
}

/** Thermal conductivity of air, W m-1 K-1 (Eucken relation). 300 K gives about 0.025. */
export function thermalConductivity(tk: number): number {
  return (CP + 1.25 * R_AIR) * viscosity(tk);
}

function diffusivity(tk: number, pairHpa: number): number {
  const pcrit13 = (36.4 * 218.0) ** (1 / 3);
  const tcrit512 = (132.0 * 647.3) ** (5 / 12);
  const tcrit12 = Math.sqrt(132.0 * 647.3);
  const mmix = Math.sqrt(1 / M_AIR + 1 / M_H2O);
  return ((3.64e-4 * (tk / tcrit12) ** 2.334 * pcrit13 * tcrit512 * mmix) / (pairHpa / 1013.25)) * 1e-4;
}

/** Latent heat of vaporisation, J kg-1 (valid roughly 283-313 K). */
function evap(tk: number): number {
  return ((313.15 - tk) / 30) * -71100 + 2.4073e6;
}

/** Clear-sky atmospheric emissivity (Oke); rh is a fraction. */
function emisAtm(tk: number, rh: number): number {
  return 0.575 * (rh * esat(tk)) ** 0.143;
}

function hSphere(tk: number, pairHpa: number, speed: number): number {
  const density = (pairHpa * 100) / (R_AIR * tk);
  const re = (Math.max(speed, MIN_SPEED) * density * D_GLOBE) / viscosity(tk);
  const nu = 2 + 0.6 * Math.sqrt(re) * PR ** 0.3333;
  return (nu * thermalConductivity(tk)) / D_GLOBE;
}

function hCylinder(tk: number, pairHpa: number, speed: number): number {
  const density = (pairHpa * 100) / (R_AIR * tk);
  const re = (Math.max(speed, MIN_SPEED) * density * D_WICK) / viscosity(tk);
  const nu = 0.281 * re ** (1 - 0.4) * PR ** (1 - 0.56);
  return (nu * thermalConductivity(tk)) / D_WICK;
}

export interface LiljegrenInput {
  tempC: number;
  rh: number; // %
  pressureHpa?: number; // default 1013.25
  /** Wind at 2 m (m/s). Use {@link windAt2m} to convert a 10 m forecast wind. */
  wind2mMs: number;
  solarWm2: number; // global horizontal shortwave
  /** Direct-beam share of the solar radiation, 0 to 0.9. */
  directFraction: number;
  cosZenith: number;
}

function solveGlobe(ta: number, rh: number, p: number, speed: number, solar: number, fdir: number, cza: number): number {
  const emis = emisAtm(ta, rh);
  const beam = fdir > 0 && cza > CZA_MIN ? fdir * (1 / (2 * cza) - 1) : 0;
  let tg = ta;
  for (let i = 0; i < MAX_ITER; i++) {
    const h = hSphere(0.5 * (tg + ta), p, speed);
    const next =
      (0.5 * (emis * ta ** 4 + EMIS_SFC * ta ** 4) -
        (h / (STEFANB * EMIS_GLOBE)) * (tg - ta) +
        (solar / (2 * STEFANB * EMIS_GLOBE)) * (1 - ALB_GLOBE) * (beam + 1 + ALB_SFC)) **
      0.25;
    if (Math.abs(next - tg) < CONVERGENCE) return next - K0;
    tg = 0.9 * tg + 0.1 * next;
  }
  return NaN;
}

function solveNaturalWetBulb(ta: number, rh: number, p: number, speed: number, solar: number, fdir: number, cza: number): number {
  const sza = Math.acos(Math.min(1, Math.max(-1, cza > CZA_MIN ? cza : 1)));
  const emis = emisAtm(ta, rh);
  const eair = rh * esat(ta);
  let tw = dewPoint(eair);
  for (let i = 0; i < MAX_ITER; i++) {
    const tref = 0.5 * (tw + ta);
    const h = hCylinder(tref, p, speed);
    const fatm =
      STEFANB * EMIS_WICK * (0.5 * (emis * ta ** 4 + EMIS_SFC * ta ** 4) - tw ** 4) +
      (1 - ALB_WICK) *
        solar *
        ((1 - fdir) * (1 + (0.25 * D_WICK) / L_WICK) + fdir * (Math.tan(sza) / Math.PI + (0.25 * D_WICK) / L_WICK) + ALB_SFC);
    const ewick = esat(tw);
    const density = (p * 100) / (R_AIR * tref);
    const sc = viscosity(tref) / (density * diffusivity(tref, p));
    const next = ta - (evap(tref) / RATIO) * ((ewick - eair) / (p - ewick)) * (PR / sc) ** 0.56 + fatm / h;
    if (Math.abs(next - tw) < CONVERGENCE) return next - K0;
    tw = 0.9 * tw + 0.1 * next;
  }
  return NaN;
}

/**
 * Outdoor WBGT in the sun, degrees C. Returns NaN if the iteration fails to converge, so the
 * caller can fall back to a simpler estimate instead of showing a wrong number.
 */
export function wbgtLiljegren(i: LiljegrenInput): number {
  const ta = i.tempC + K0;
  const rh = Math.min(1, Math.max(0.01, i.rh / 100));
  const p = i.pressureHpa ?? 1013.25;
  const cza = i.cosZenith;
  const fdir = cza < CZA_MIN ? 0 : Math.min(0.9, Math.max(0, i.directFraction));
  const solar = Math.max(0, i.solarWm2);
  const tg = solveGlobe(ta, rh, p, i.wind2mMs, solar, fdir, cza);
  const tnwb = solveNaturalWetBulb(ta, rh, p, i.wind2mMs, solar, fdir, cza);
  return 0.7 * tnwb + 0.2 * tg + 0.1 * i.tempC;
}

// Pasquill-Gifford stability class by wind-speed row and radiation column (Liljegren 2008; Kong & Huber 2022).
const STABILITY = [
  [1, 1, 2, 4, 0, 5, 6, 0],
  [1, 2, 3, 4, 0, 5, 6, 0],
  [2, 2, 3, 4, 0, 4, 4, 0],
  [3, 3, 4, 4, 0, 0, 0, 0],
  [3, 4, 4, 4, 0, 0, 0, 0],
];
const URBAN_EXPONENT = [0.15, 0.15, 0.2, 0.25, 0.3, 0.3];

/** 10 m forecast wind to 2 m using the stability-dependent power law, floored at 0.13 m/s. */
export function windAt2m(wind10Ms: number, cosZenith: number, solarWm2: number): number {
  const day = cosZenith > 0;
  const col = !day ? 5 : solarWm2 >= 925 ? 0 : solarWm2 >= 675 ? 1 : solarWm2 >= 175 ? 2 : 3;
  const v = wind10Ms;
  const row = day
    ? v >= 6 ? 4 : v >= 5 ? 3 : v >= 3 ? 2 : v >= 2 ? 1 : 0
    : v >= 2.5 ? 2 : v >= 2 ? 1 : 0;
  const cls = STABILITY[row][col] || 6; // 0 = unlisted combination; the reference indexes the last (urban 0.30) exponent
  return Math.max(wind10Ms * (2 / 10) ** URBAN_EXPONENT[cls - 1], MIN_SPEED);
}
