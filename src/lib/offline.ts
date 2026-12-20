/**
 * Pure helpers for the offline mode: a saved copy of each school's last forecast, and how to
 * describe its age. Kept free of browser APIs so it can be unit tested.
 */

/** A forecast copy older than this is shown as out of date rather than as today's plan. */
export const STALE_AFTER_MS = 3 * 3_600_000;
/** Copies are dropped after this long; a week-old plan is worse than none. */
export const DROP_AFTER_MS = 3 * 86_400_000;

export interface Snapshot<T> {
  at: number;
  days: T[];
}

export const snapshotKey = (id: string) => `hb:fc:${id}`;

/** "just now", "12 min ago", "3 h ago", "2 days ago". Never negative, so a clock set backwards stays readable. */
export function formatAge(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  if (s < 90) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 36) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

/** Parse a stored snapshot; returns null if it is malformed, from the future, or too old to trust. */
export function parseSnapshot<T>(raw: unknown, now: number, isDay: (d: unknown) => d is T): Snapshot<T> | null {
  if (!raw || typeof raw !== "object") return null;
  const { at, days } = raw as Record<string, unknown>;
  if (typeof at !== "number" || !Number.isFinite(at) || at > now + 60_000 || now - at > DROP_AFTER_MS) return null;
  if (!Array.isArray(days) || days.length === 0 || days.length > 10 || !days.every(isDay)) return null;
  return { at, days };
}

export const isStale = (at: number, now: number): boolean => now - at > STALE_AFTER_MS;

/**
 * A snapshot only describes "today" if its first day is still today. The school's own calendar date is
 * not known offline (no timezone lookup), so callers pass the device date: good enough to warn that
 * the saved plan is for an earlier day.
 */
export function coversToday(firstDay: string, nowLocalDate: string): boolean {
  return firstDay >= nowLocalDate;
}
