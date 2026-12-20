import { toMin } from "@/lib/heat/recommend";
import type { SchoolProfile } from "@/lib/heat/types";
import { isLang, type Lang } from "@/lib/i18n/alerts";
import { typicalSchool } from "@/lib/profile";
import { one, type SP } from "@/lib/query";

/**
 * A school the user can save, share by link, or build themselves: where it is plus its timetable.
 * It round-trips through URL parameters (so every school page is shareable) and through
 * localStorage (so it can be saved in the browser). Everything here is pure and tested.
 */
export interface SchoolSpec {
  name: string;
  place?: string;
  lat: number;
  lon: number;
  /** ISO 3166-1 alpha-2; picks the rule pack and the first alert language. */
  cc?: string;
  /** Set when this is one of the built-in demo schools; the page is then /s/<seedId>. */
  seedId?: string;
  profile: SchoolProfile;
}

export interface SavedSchool extends SchoolSpec {
  id: string;
  savedAt: number;
}

export interface RecentView {
  id: string;
  name: string;
  place?: string;
  href: string;
  at: number;
}

export interface Prefs {
  lang?: Lang;
  /** Browser notification when a saved school reaches at least this level (1 to 4). 0 or absent = off. */
  notifyAt?: number;
}

export const MAX_PERIODS = 6;
export const MAX_SAVED = 40;
export const MAX_RECENT = 8;

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isTime = (s: unknown): s is string => typeof s === "string" && TIME.test(s);

const cleanName = (s: unknown, max: number): string =>
  typeof s === "string" ? s.replace(/[,;|<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";

/** Place labels are free text ("Khulna, Bangladesh"), so commas stay; markup characters do not. */
const cleanPlace = (s: unknown): string | undefined =>
  (typeof s === "string" ? s.replace(/[;|<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) : "") || undefined;

/** Validate a profile from untrusted input (URL, localStorage, imported file). Returns null when unusable. */
export function cleanProfile(raw: unknown, fallbackName = "School"): SchoolProfile | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const start = isTime(r.start) ? r.start : null;
  const end = isTime(r.end) ? r.end : null;
  if (!start || !end || toMin(end) <= toMin(start)) return null;
  const periods: SchoolProfile["outdoorPeriods"] = [];
  if (Array.isArray(r.outdoorPeriods)) {
    for (const p of r.outdoorPeriods.slice(0, MAX_PERIODS)) {
      if (!p || typeof p !== "object") continue;
      const q = p as Record<string, unknown>;
      const name = cleanName(q.name, 24);
      if (!name || !isTime(q.start) || !isTime(q.end) || toMin(q.end) <= toMin(q.start)) continue;
      periods.push({ name, start: q.start, end: q.end, vigorous: q.vigorous === true });
    }
  }
  return {
    name: cleanName(r.name, 80) || fallbackName,
    level: r.level === "secondary" ? "secondary" : "primary",
    start,
    end,
    outdoorPeriods: periods,
    cooledClassrooms: r.cooledClassrooms === true,
  };
}

const validLat = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 90;
const validLon = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= 180;

/** Validate a whole spec from untrusted input. */
export function cleanSpec(raw: unknown): SchoolSpec | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const profile = cleanProfile(r.profile, cleanName(r.name, 80) || "School");
  if (!profile || !validLat(r.lat) || !validLon(r.lon)) return null;
  const cc = typeof r.cc === "string" && /^[A-Za-z]{2}$/.test(r.cc) ? r.cc.toUpperCase() : undefined;
  const seedId = typeof r.seedId === "string" && /^[a-z0-9-]{1,40}$/.test(r.seedId) ? r.seedId : undefined;
  const place = cleanPlace(r.place);
  return { name: profile.name, place, lat: r.lat, lon: r.lon, cc, seedId, profile };
}

/** Parse the school described by a page's query string (the /check page and the JSON API). */
export function parseSpec(sp: SP): SchoolSpec | null {
  const lat = Number(one(sp.lat));
  const lon = Number(one(sp.lon));
  if (one(sp.lat) == null || one(sp.lon) == null || !validLat(lat) || !validLon(lon)) return null;
  const name = cleanName(one(sp.name), 80) || "School";
  const level = one(sp.level) === "secondary" ? "secondary" : "primary";
  const base = typicalSchool(name, level, one(sp.cooled) === "1");
  const start = one(sp.start);
  const end = one(sp.end);
  if (isTime(start) && isTime(end) && toMin(end) > toMin(start)) {
    base.start = start;
    base.end = end;
  }
  const rawPeriods = sp.p == null ? null : Array.isArray(sp.p) ? sp.p : [sp.p];
  if (rawPeriods) {
    const periods: SchoolProfile["outdoorPeriods"] = [];
    for (const s of rawPeriods.slice(0, MAX_PERIODS)) {
      const [pn, ps, pe, pv] = s.split(",");
      const cleaned = cleanProfile({ start: "00:00", end: "23:59", outdoorPeriods: [{ name: pn, start: ps, end: pe, vigorous: pv === "1" }] });
      if (cleaned && cleaned.outdoorPeriods[0]) periods.push(cleaned.outdoorPeriods[0]);
    }
    base.outdoorPeriods = periods;
  }
  const cc = one(sp.cc)?.toUpperCase();
  return {
    name,
    place: cleanPlace(one(sp.place)),
    lat,
    lon,
    cc: cc && /^[A-Z]{2}$/.test(cc) ? cc : undefined,
    profile: base,
  };
}

/** The query parameters that describe a school. Inverse of parseSpec. */
export function specParams(spec: SchoolSpec): URLSearchParams {
  const q = new URLSearchParams();
  q.set("lat", spec.lat.toFixed(4));
  q.set("lon", spec.lon.toFixed(4));
  q.set("name", spec.name);
  if (spec.place) q.set("place", spec.place);
  if (spec.cc) q.set("cc", spec.cc);
  q.set("level", spec.profile.level);
  if (spec.profile.cooledClassrooms) q.set("cooled", "1");
  q.set("start", spec.profile.start);
  q.set("end", spec.profile.end);
  if (spec.profile.outdoorPeriods.length === 0) q.set("p", "-");
  for (const p of spec.profile.outdoorPeriods) q.append("p", `${cleanName(p.name, 24)},${p.start},${p.end},${p.vigorous ? 1 : 0}`);
  return q;
}

/** URLSearchParams to the plain-object shape that the page code uses. */
export function spFromSearchParams(sp: URLSearchParams): SP {
  const out: SP = {};
  for (const k of new Set(sp.keys())) {
    const all = sp.getAll(k);
    out[k] = all.length > 1 ? all : all[0];
  }
  return out;
}

/** "p=-" is the explicit "no outdoor periods" marker; it parses to an empty list. */
export function parseSpecFromParams(sp: URLSearchParams): SchoolSpec | null {
  return parseSpec(spFromSearchParams(sp));
}

export function specFromSeed(s: {
  id: string;
  city: string;
  countryCode: string;
  lat: number;
  lon: number;
} & SchoolProfile): SchoolSpec {
  return {
    name: s.name,
    place: s.city,
    lat: s.lat,
    lon: s.lon,
    cc: s.countryCode,
    seedId: s.id,
    profile: {
      name: s.name,
      level: s.level,
      start: s.start,
      end: s.end,
      outdoorPeriods: s.outdoorPeriods,
      cooledClassrooms: s.cooledClassrooms,
    },
  };
}

const r2 = (n: number) => n.toFixed(2);

/** Stable id. Demo schools use their own id; custom schools are keyed by place and name so saving again replaces. */
export const specId = (s: SchoolSpec): string => (s.seedId ? `seed:${s.seedId}` : `c:${r2(s.lat)},${r2(s.lon)}:${s.name.toLowerCase()}`);

export function pageHref(spec: SchoolSpec, extra: Record<string, string | undefined> = {}): string {
  const q = spec.seedId ? new URLSearchParams() : specParams(spec);
  for (const [k, v] of Object.entries(extra)) if (v) q.set(k, v);
  const s = q.toString();
  const path = spec.seedId ? `/s/${spec.seedId}` : "/check";
  return s ? `${path}?${s}` : path;
}

/** The printable weekly planner for this school. */
export function weekHref(spec: SchoolSpec, lang?: string): string {
  const q = spec.seedId ? new URLSearchParams({ school: spec.seedId }) : specParams(spec);
  if (lang) q.set("lang", lang);
  return `/week?${q.toString()}`;
}

/** Query string for /api/forecast. */
export function apiQuery(spec: SchoolSpec): string {
  return spec.seedId ? `school=${encodeURIComponent(spec.seedId)}` : specParams(spec).toString();
}

export function addSaved(list: SavedSchool[], spec: SchoolSpec, now = Date.now()): SavedSchool[] {
  const id = specId(spec);
  const rest = list.filter((s) => s.id !== id);
  return [{ ...spec, id, savedAt: now }, ...rest].slice(0, MAX_SAVED);
}

export const removeSaved = (list: SavedSchool[], id: string): SavedSchool[] => list.filter((s) => s.id !== id);

export const isSaved = (list: SavedSchool[], spec: SchoolSpec): boolean => list.some((s) => s.id === specId(spec));

/** Turn anything read back from storage or an imported file into a safe list. Bad entries are dropped. */
export function sanitizeSaved(raw: unknown): SavedSchool[] {
  const arr = Array.isArray(raw) ? raw : raw && typeof raw === "object" && Array.isArray((raw as { saved?: unknown }).saved) ? (raw as { saved: unknown[] }).saved : [];
  const out: SavedSchool[] = [];
  const seen = new Set<string>();
  for (const item of arr.slice(0, MAX_SAVED)) {
    const spec = cleanSpec(item);
    if (!spec) continue;
    const id = specId(spec);
    if (seen.has(id)) continue;
    seen.add(id);
    const at = (item as { savedAt?: unknown }).savedAt;
    out.push({ ...spec, id, savedAt: typeof at === "number" && Number.isFinite(at) ? at : 0 });
  }
  return out;
}

export function pushRecent(list: RecentView[], entry: Omit<RecentView, "at">, now = Date.now()): RecentView[] {
  return [{ ...entry, at: now }, ...list.filter((r) => r.id !== entry.id)].slice(0, MAX_RECENT);
}

export function sanitizePrefs(raw: unknown): Prefs {
  if (!raw || typeof raw !== "object") return {};
  const r = raw as Record<string, unknown>;
  const out: Prefs = {};
  if (typeof r.lang === "string" && isLang(r.lang)) out.lang = r.lang;
  if (typeof r.notifyAt === "number" && Number.isInteger(r.notifyAt) && r.notifyAt >= 1 && r.notifyAt <= 4) out.notifyAt = r.notifyAt;
  return out;
}

/** Checklist suggestions by risk level. Generic good practice, not a protocol; the page says so. */
export interface CheckItem {
  id: string;
  text: string;
  minLevel: number;
}

export const CHECKLIST: CheckItem[] = [
  { id: "water", text: "Drinking water is available and bottles are filled", minLevel: 0 },
  { id: "shade", text: "Shaded or indoor spots are identified for outdoor time", minLevel: 0 },
  { id: "remind", text: "Remind students to drink before and during outdoor time", minLevel: 1 },
  { id: "plan", text: "Outdoor periods changed as the plan above suggests", minLevel: 2 },
  { id: "care", text: "Staff know which students may need extra care (unwell, tire easily, health conditions)", minLevel: 2 },
  { id: "rest", text: "A cool, shaded rest area and cool water are ready if a child feels unwell", minLevel: 2 },
  { id: "notice", text: "Notice sent home in the families' language", minLevel: 3 },
  { id: "emergency", text: "Staff know the emergency number and the signs of heat stroke (see the guide)", minLevel: 3 },
  { id: "decide", text: "Head or district decision recorded on whether to shorten the day or close", minLevel: 4 },
];

export const checklistFor = (level: number): CheckItem[] => CHECKLIST.filter((c) => c.minLevel <= level);

export const checklistKey = (schoolId: string, date: string): string => `hb:check:${schoolId}:${date}`;
