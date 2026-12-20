import type { SchoolProfile } from "@/lib/heat/types";

export interface SeedSchool extends SchoolProfile {
  id: string;
  city: string;
  /** ISO 3166-1 alpha-2, used to pick a rule pack and the default alert language. */
  countryCode: string;
  lang: "en" | "bn" | "hi" | "es" | "tl" | "sw";
  lat: number;
  lon: number;
}

const PRIMARY_PERIODS = [
  { name: "PE", start: "10:00", end: "11:00", vigorous: true },
  { name: "Recess", start: "12:00", end: "12:30", vigorous: false },
];

/**
 * Demo schools. Names are generic and coordinates are district centres, not real campuses:
 * the point is to show how the tool behaves in different climates. Any real school can be added
 * from the search box (geocoded) or the custom-school form.
 */
export const SEED_SCHOOLS: SeedSchool[] = [
  { id: "dhaka-mirpur", name: "Demo Primary School, Mirpur", city: "Dhaka", countryCode: "BD", lang: "bn", lat: 23.8223, lon: 90.3654, level: "primary", start: "08:00", end: "13:00", outdoorPeriods: PRIMARY_PERIODS, cooledClassrooms: false },
  { id: "dhaka-uttara", name: "Demo Secondary School, Uttara", city: "Dhaka", countryCode: "BD", lang: "bn", lat: 23.8759, lon: 90.3795, level: "secondary", start: "08:00", end: "14:00", outdoorPeriods: [{ name: "PE", start: "11:00", end: "12:00", vigorous: true }], cooledClassrooms: false },
  { id: "dhaka-old", name: "Demo Primary School, Old Dhaka", city: "Dhaka", countryCode: "BD", lang: "bn", lat: 23.7104, lon: 90.4074, level: "primary", start: "08:30", end: "13:30", outdoorPeriods: PRIMARY_PERIODS, cooledClassrooms: false },
  { id: "manila-quezon", name: "Demo Elementary School, Quezon City", city: "Manila", countryCode: "PH", lang: "tl", lat: 14.676, lon: 121.0437, level: "primary", start: "07:30", end: "12:30", outdoorPeriods: [{ name: "PE", start: "09:30", end: "10:30", vigorous: true }, { name: "Recess", start: "10:30", end: "10:50", vigorous: false }], cooledClassrooms: false },
  { id: "manila-tondo", name: "Demo Elementary School, Tondo", city: "Manila", countryCode: "PH", lang: "tl", lat: 14.6194, lon: 120.9667, level: "primary", start: "07:30", end: "12:30", outdoorPeriods: [{ name: "PE", start: "09:30", end: "10:30", vigorous: true }], cooledClassrooms: false },
  { id: "nairobi-kibera", name: "Demo Primary School, Kibera", city: "Nairobi", countryCode: "KE", lang: "sw", lat: -1.3133, lon: 36.7876, level: "primary", start: "08:00", end: "15:30", outdoorPeriods: [{ name: "PE", start: "11:00", end: "12:00", vigorous: true }, { name: "Break", start: "13:00", end: "13:40", vigorous: false }], cooledClassrooms: false },
  { id: "delhi-rohini", name: "Demo Senior School, Rohini", city: "Delhi", countryCode: "IN", lang: "hi", lat: 28.7383, lon: 77.0822, level: "secondary", start: "07:30", end: "14:00", outdoorPeriods: [{ name: "PE", start: "10:00", end: "11:00", vigorous: true }], cooledClassrooms: false },
  { id: "phoenix-central", name: "Demo Elementary School, Central Phoenix", city: "Phoenix", countryCode: "US", lang: "en", lat: 33.4942, lon: -112.0733, level: "primary", start: "08:00", end: "15:00", outdoorPeriods: [{ name: "PE", start: "10:30", end: "11:15", vigorous: true }, { name: "Recess", start: "12:00", end: "12:30", vigorous: false }], cooledClassrooms: true },
  { id: "mexico-iztapalapa", name: "Escuela Primaria Demo, Iztapalapa", city: "Mexico City", countryCode: "MX", lang: "es", lat: 19.3574, lon: -99.0564, level: "primary", start: "08:00", end: "12:30", outdoorPeriods: [{ name: "Educación física", start: "10:00", end: "11:00", vigorous: true }], cooledClassrooms: false },
];

export const findSeed = (id: string) => SEED_SCHOOLS.find((s) => s.id === id);

export interface ReplayScenario {
  id: string;
  title: string;
  blurb: string;
  schoolId: string;
  start: string;
  end: string;
  /** The day shown first. */
  focus: string;
}

export const REPLAYS: ReplayScenario[] = [
  {
    id: "dhaka-2024-04",
    title: "Bangladesh heatwave, April 2024",
    blurb:
      "Schools in Bangladesh were closed nationwide for a week. Here is what Heat Bell would have said each morning, hour by hour, from archived weather and air quality.",
    schoolId: "dhaka-mirpur",
    start: "2024-04-26",
    end: "2024-04-30",
    focus: "2024-04-29",
  },
];
