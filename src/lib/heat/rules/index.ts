import { DEFAULT_PACK } from "./default";
import type { RulePack } from "./types";

/** Default bands plus the authority's own announced trigger, kept as a reference line. */
const BANGLADESH_PACK: RulePack = {
  ...DEFAULT_PACK,
  id: "bd",
  name: "Bangladesh (default bands + ministry 42 C district trigger as a reference)",
  referenceTriggers: [
    {
      label: "Education ministry: close institutions in any district above 42 C (Apr 2024)",
      tempC: 42,
      source: "https://eastend24.com/schools-to-remain-closed-if-temperature-exceeds-42-degrees-edu-minister/",
    },
  ],
};

const PACKS: Record<string, RulePack> = { bd: BANGLADESH_PACK };

/** ISO 3166-1 alpha-2 country code (any case) -> rule pack. Falls back to the default. */
export function getPack(countryCode?: string | null): RulePack {
  return (countryCode && PACKS[countryCode.toLowerCase()]) || DEFAULT_PACK;
}

export { DEFAULT_PACK };
export type { RulePack };
