/**
 * Solar geometry for the Liljegren WBGT model: where the sun is, and how much of the
 * measured shortwave radiation is the direct beam.
 *
 * Position: NOAA General Solar Position Calculations (Meeus), accurate to well under
 * a degree, which is far finer than the hourly weather data it is combined with.
 * Beam fraction: Erbs, Klein & Duffie (1982) diffuse-fraction correlation on the
 * clearness index, so only global shortwave radiation (which Open-Meteo provides) is needed.
 */

const RAD = Math.PI / 180;
const SOLAR_CONSTANT = 1361; // W/m2
const MS_PER_DAY = 86_400_000;

/** Julian day for a UTC epoch in milliseconds. */
const julianDay = (utcMs: number) => utcMs / MS_PER_DAY + 2440587.5;

/** Cosine of the solar zenith angle at (lat, lon) degrees and a UTC instant. Negative = sun below horizon. */
export function cosZenith(latDeg: number, lonDeg: number, utcMs: number): number {
  const T = (julianDay(utcMs) - 2451545) / 36525;
  const L0 = (280.46646 + T * (36000.76983 + T * 0.0003032)) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const Mr = M * RAD;
  const C =
    Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) +
    Math.sin(3 * Mr) * 0.000289;
  const omega = (125.04 - 1934.136 * T) * RAD;
  const lambda = (L0 + C - 0.00569 - 0.00478 * Math.sin(omega)) * RAD;
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = (eps0 + 0.00256 * Math.cos(omega)) * RAD;
  const decl = Math.asin(Math.sin(eps) * Math.sin(lambda));

  const y = Math.tan(eps / 2) ** 2;
  const L0r = L0 * RAD;
  const eqTimeMin =
    (4 *
      (y * Math.sin(2 * L0r) -
        2 * e * Math.sin(Mr) +
        4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r) -
        0.5 * y * y * Math.sin(4 * L0r) -
        1.25 * e * e * Math.sin(2 * Mr))) /
    RAD;

  const utcMinutes = ((((utcMs % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY) / 60_000);
  const solarMinutes = utcMinutes + eqTimeMin + 4 * lonDeg;
  const hourAngle = (solarMinutes / 4 - 180) * RAD;
  const lat = latDeg * RAD;
  return Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(hourAngle);
}

/** Extraterrestrial irradiance on a surface normal to the beam, corrected for Earth-Sun distance. */
function extraterrestrial(utcMs: number): number {
  const doy = (julianDay(utcMs) - 2451544.5) % 365.25;
  return SOLAR_CONSTANT * (1 + 0.033 * Math.cos((2 * Math.PI * doy) / 365.25));
}

/**
 * Fraction of global horizontal irradiance that is direct beam, from the clearness index.
 * Returns 0 when the sun is (nearly) down or there is no radiation.
 */
export function directFraction(ghiWm2: number, cosZ: number, utcMs: number): number {
  if (ghiWm2 <= 0 || cosZ <= 0.0873) return 0; // below ~5 degrees elevation the ratio is meaningless
  const kt = Math.min(1, ghiWm2 / (extraterrestrial(utcMs) * cosZ));
  let kd: number; // diffuse fraction
  if (kt <= 0.22) kd = 1 - 0.09 * kt;
  else if (kt <= 0.8) kd = 0.9511 - 0.1604 * kt + 4.388 * kt ** 2 - 16.638 * kt ** 3 + 12.336 * kt ** 4;
  else kd = 0.165;
  return Math.min(0.9, Math.max(0, 1 - kd));
}

/** UTC epoch (ms) of a local "YYYY-MM-DDTHH:MM" timestamp given the local UTC offset in seconds. */
export function localToUtcMs(local: string, utcOffsetSeconds: number): number {
  const y = Number(local.slice(0, 4));
  const mo = Number(local.slice(5, 7)) - 1;
  const d = Number(local.slice(8, 10));
  const h = Number(local.slice(11, 13) || 0);
  const mi = Number(local.slice(14, 16) || 0);
  return Date.UTC(y, mo, d, h, mi) - utcOffsetSeconds * 1000;
}
