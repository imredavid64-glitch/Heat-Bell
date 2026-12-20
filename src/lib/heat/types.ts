/** Risk levels shared by heat and air quality. 0 = no action, 4 = extreme. */
export type RiskLevel = 0 | 1 | 2 | 3 | 4;

export const LEVEL_NAMES = ["low", "moderate", "high", "severe", "extreme"] as const;

/** One hour of weather, in the school's LOCAL time. `time` is "YYYY-MM-DDTHH:00". */
export interface HourlyPoint {
  time: string;
  tempC: number;
  rh: number; // %
  windMs: number; // 10 m wind, m/s
  solarWm2: number; // shortwave radiation, W/m2 (mean of the preceding hour)
  /** cos(solar zenith) at the middle of the hour; present when the location is known. */
  cosZenith?: number;
  /** Direct-beam share of the shortwave radiation, 0 to 0.9. */
  directFraction?: number;
  aqi?: number | null; // US AQI
}

export interface OutdoorPeriod {
  name: string;
  start: string; // "HH:MM"
  end: string;
  vigorous: boolean; // PE / sport vs. assembly / recess
}

export interface SchoolProfile {
  name: string;
  level: "primary" | "secondary";
  start: string; // "HH:MM"
  end: string;
  outdoorPeriods: OutdoorPeriod[];
  /** Fans-only classrooms count as NOT cooled. True only for AC / real cooling. */
  cooledClassrooms: boolean;
}

export type DriverKind = "wbgt" | "heat_index" | "aqi";

export interface Driver {
  kind: DriverKind;
  level: RiskLevel;
  value: number;
  unit: string;
  /** The threshold that was crossed (lower bound of this level), if any. */
  threshold?: number;
}

export interface HourAssessment {
  time: string;
  hour: number;
  level: RiskLevel;
  heatLevel: RiskLevel;
  aqiLevel: RiskLevel;
  /** Heat level for someone indoors in shade (no sun term, no AQ). */
  indoorHeatLevel: RiskLevel;
  tempC: number;
  rh: number;
  heatIndexC: number;
  wbgtShadeC: number;
  wbgtSunC: number;
  aqi: number | null;
  drivers: Driver[];
}
