import { LEVEL_NAMES } from "@/lib/heat/types";

export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** A risk level as colour plus a text label (colour is never the only signal). */
export function LevelPill({ level }: { level: number }) {
  return <span className={`pill lv${level}`}>{cap(LEVEL_NAMES[level as 0 | 1 | 2 | 3 | 4])}</span>;
}
