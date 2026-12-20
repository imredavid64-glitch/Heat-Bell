import { fToC } from "../physics";
import type { RulePack } from "./types";

export const DEFAULT_PACK: RulePack = {
  id: "default",
  name: "Heat Bell default (WBGT school bands + NWS heat index + US AQI)",
  // Texas school WBGT rule: <82 F no change; 82+ adjust; 87+ restrict; 89.1+ further limits.
  // https://www.kbtx.com/2026/07/31/new-heat-safety-rule-takes-effect-texas-schools/
  wbgtBandsC: [fToC(82), fToC(87), fToC(89.1)],
  // NWS heat index: extreme caution 90 F, danger 103 F, extreme danger 125 F.
  // https://www.weather.gov/safety/heat-index
  heatIndexBandsC: [fToC(90), fToC(103), fToC(125)],
  // EPA AQI: 101 unhealthy for sensitive groups, 151 unhealthy, 201 very unhealthy, 301 hazardous.
  // School guidance: https://www.gasp-pgh.org/students-raise-a-flag-and-raise-air-quality-awareness-1
  aqiBands: [101, 151, 201, 301],
  referenceTriggers: [],
  sources: [
    "https://www.kbtx.com/2026/07/31/new-heat-safety-rule-takes-effect-texas-schools/",
    "https://www.weather.gov/safety/heat-index",
    "https://www.gasp-pgh.org/students-raise-a-flag-and-raise-air-quality-awareness-1",
    "https://www.smogreport.com/for-parents/",
  ],
};
