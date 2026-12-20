export interface ReferenceTrigger {
  label: string;
  /** District air temperature at which the authority acts. */
  tempC: number;
  source: string;
}

/**
 * Thresholds are DATA with a source. Lower bounds: index 0 is the start of level 1, etc.
 * The LLM never reads or writes these.
 */
export interface RulePack {
  id: string;
  name: string;
  /** WBGT (C) where levels 1, 2, 3 begin. */
  wbgtBandsC: [number, number, number];
  /** Heat index (C) where levels 1, 2, 3 begin. */
  heatIndexBandsC: [number, number, number];
  /** US AQI where levels 1, 2, 3, 4 begin. */
  aqiBands: [number, number, number, number];
  referenceTriggers: ReferenceTrigger[];
  sources: string[];
}
