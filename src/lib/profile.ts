import type { Lang } from "@/lib/i18n/alerts";
import type { SchoolProfile } from "@/lib/heat/types";

/** Alert language offered first for a country. English is always one tap away. */
const COUNTRY_LANG: Record<string, Lang> = {
  BD: "bn",
  IN: "hi",
  PH: "tl",
  KE: "sw",
  TZ: "sw",
  MX: "es",
  ES: "es",
  AR: "es",
  CO: "es",
  PE: "es",
  CL: "es",
};

export const defaultLang = (cc?: string): Lang => COUNTRY_LANG[(cc ?? "").toUpperCase()] ?? "en";

/** A typical school day for a place the user searched for. The page says it is assumed. */
export function typicalSchool(name: string, level: "primary" | "secondary", cooled: boolean): SchoolProfile {
  return {
    name,
    level,
    start: "08:00",
    end: "14:00",
    outdoorPeriods: [
      { name: "PE", start: "10:00", end: "11:00", vigorous: true },
      { name: "Recess", start: "12:00", end: "12:30", vigorous: false },
    ],
    cooledClassrooms: cooled,
  };
}
