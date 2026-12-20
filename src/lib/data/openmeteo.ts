import { cosZenith, directFraction, localToUtcMs } from "@/lib/heat/solar";
import type { HourlyPoint } from "@/lib/heat/types";

// Open-Meteo is free for non-commercial use; attribution (CC BY 4.0) is shown in the footer.
const FORECAST = "https://api.open-meteo.com/v1/forecast";
const ARCHIVE = "https://archive-api.open-meteo.com/v1/archive";
const AIR = "https://air-quality-api.open-meteo.com/v1/air-quality";
const GEOCODE = "https://geocoding-api.open-meteo.com/v1/search";

const WEATHER_VARS = "temperature_2m,relative_humidity_2m,wind_speed_10m,shortwave_radiation";

export interface WeatherResponse {
  latitude?: number;
  longitude?: number;
  utc_offset_seconds?: number;
  timezone?: string;
  hourly: {
    time: string[];
    temperature_2m: (number | null)[];
    relative_humidity_2m: (number | null)[];
    wind_speed_10m: (number | null)[];
    shortwave_radiation: (number | null)[];
  };
}

export interface AirResponse {
  hourly: { time: string[]; us_aqi: (number | null)[] };
}

/**
 * Join a weather response and an optional air-quality response on their local timestamps.
 * Hours with a missing core weather value are dropped rather than guessed.
 * When the response carries its coordinates and UTC offset, each hour also gets the solar
 * geometry the Liljegren WBGT needs. Open-Meteo radiation is the mean of the preceding hour,
 * so the sun is placed at the middle of that hour.
 */
export function parseHourly(weather: WeatherResponse, air?: AirResponse | null): HourlyPoint[] {
  const aqiByTime = new Map<string, number | null>();
  if (air) air.hourly.time.forEach((t, i) => aqiByTime.set(t, air.hourly.us_aqi[i] ?? null));

  const h = weather.hourly;
  const { latitude, longitude, utc_offset_seconds: offset } = weather;
  const located = latitude != null && longitude != null && offset != null;
  const out: HourlyPoint[] = [];
  h.time.forEach((time, i) => {
    const tempC = h.temperature_2m[i];
    const rh = h.relative_humidity_2m[i];
    if (tempC == null || rh == null) return;
    const solarWm2 = h.shortwave_radiation[i] ?? 0;
    const point: HourlyPoint = {
      time,
      tempC,
      rh,
      windMs: h.wind_speed_10m[i] ?? 0,
      solarWm2,
      aqi: aqiByTime.get(time) ?? null,
    };
    if (located) {
      const utc = localToUtcMs(time, offset) - 30 * 60_000;
      point.cosZenith = cosZenith(latitude, longitude, utc);
      point.directFraction = directFraction(solarWm2, point.cosZenith, utc);
    }
    out.push(point);
  });
  return out;
}

/** Group hourly points by local date ("YYYY-MM-DD"). */
export function groupByDate(points: HourlyPoint[]): Map<string, HourlyPoint[]> {
  const days = new Map<string, HourlyPoint[]>();
  for (const p of points) {
    const d = p.time.slice(0, 10);
    const list = days.get(d) ?? [];
    list.push(p);
    days.set(d, list);
  }
  return days;
}

const qs = (params: Record<string, string | number>) =>
  new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)])).toString();

export const forecastUrl = (lat: number, lon: number, days = 5) =>
  `${FORECAST}?${qs({
    latitude: lat,
    longitude: lon,
    hourly: WEATHER_VARS,
    wind_speed_unit: "ms",
    forecast_days: days,
    timezone: "auto",
  })}`;

export const archiveUrl = (lat: number, lon: number, start: string, end: string) =>
  `${ARCHIVE}?${qs({
    latitude: lat,
    longitude: lon,
    start_date: start,
    end_date: end,
    hourly: WEATHER_VARS,
    wind_speed_unit: "ms",
    timezone: "auto",
  })}`;

export const airUrl = (lat: number, lon: number, opts: { days?: number; start?: string; end?: string }) =>
  `${AIR}?${qs({
    latitude: lat,
    longitude: lon,
    hourly: "us_aqi",
    timezone: "auto",
    ...(opts.start && opts.end
      ? { start_date: opts.start, end_date: opts.end }
      : { forecast_days: opts.days ?? 5 }),
  })}`;

export const geocodeUrl = (name: string, count = 6) =>
  `${GEOCODE}?${qs({ name, count, language: "en", format: "json" })}`;

async function getJson<T>(url: string, revalidateSeconds: number): Promise<T> {
  const res = await fetch(url, { next: { revalidate: revalidateSeconds } } as RequestInit);
  if (!res.ok) throw new Error(`Open-Meteo ${res.status} for ${url.split("?")[0]}`);
  return (await res.json()) as T;
}

/** Hourly forecast plus air quality. Air quality failing must not break the heat forecast. */
export async function fetchForecast(lat: number, lon: number, days = 5): Promise<HourlyPoint[]> {
  const [weather, air] = await Promise.all([
    getJson<WeatherResponse>(forecastUrl(lat, lon, days), 1800),
    getJson<AirResponse>(airUrl(lat, lon, { days }), 1800).catch(() => null),
  ]);
  return parseHourly(weather, air);
}

export async function fetchArchive(
  lat: number,
  lon: number,
  start: string,
  end: string,
): Promise<HourlyPoint[]> {
  const [weather, air] = await Promise.all([
    getJson<WeatherResponse>(archiveUrl(lat, lon, start, end), 86400),
    getJson<AirResponse>(airUrl(lat, lon, { start, end }), 86400).catch(() => null),
  ]);
  return parseHourly(weather, air);
}

export interface Place {
  name: string;
  admin1?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
}

export async function searchPlaces(name: string): Promise<Place[]> {
  if (name.trim().length < 2) return [];
  const data = await getJson<{
    results?: {
      name: string;
      admin1?: string;
      country?: string;
      country_code?: string;
      latitude: number;
      longitude: number;
      timezone?: string;
    }[];
  }>(geocodeUrl(name.trim()), 86400);
  return (data.results ?? []).map((r) => ({
    name: r.name,
    admin1: r.admin1,
    country: r.country,
    countryCode: r.country_code,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone,
  }));
}
