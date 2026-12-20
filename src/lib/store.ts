"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { addEntry, removeEntry, sanitizeLog, type NewEntry } from "@/lib/heatlog";
import {
  addSaved,
  checklistKey,
  pushRecent,
  removeSaved,
  sanitizePrefs,
  sanitizeSaved,
  type Prefs,
  type RecentView,
  type SchoolSpec,
} from "@/lib/schoolSpec";

/**
 * Browser-saved tools. Everything lives in localStorage on this device only: nothing is sent to a server.
 * Every access is wrapped, because storage can be blocked (private windows, strict settings) or full.
 * Reads go through useSyncExternalStore so server and first client render agree (both see "empty").
 */
const EVENT = "hb-store";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): boolean {
  try {
    if (value == null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    window.dispatchEvent(new Event(EVENT));
    return true;
  } catch {
    return false;
  }
}

function subscribe(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** The raw string for a key; null on the server and until storage is read. */
function useRaw(key: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
}

function parseJson(raw: string | null): unknown {
  if (raw == null) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** Has the browser finished hydrating? Lets pages avoid flashing "not saved" before storage is read. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

const SAVED = "hb:saved";
const RECENT = "hb:recent";
const PREFS = "hb:prefs";

export function useSaved() {
  const raw = useRaw(SAVED);
  const saved = useMemo(() => sanitizeSaved(parseJson(raw)), [raw]);
  const save = useCallback((spec: SchoolSpec) => write(SAVED, JSON.stringify(addSaved(sanitizeSaved(parseJson(read(SAVED))), spec))), []);
  const remove = useCallback((id: string) => write(SAVED, JSON.stringify(removeSaved(sanitizeSaved(parseJson(read(SAVED))), id))), []);
  /** Replace the whole list (used by import); input is sanitised first. Returns how many entries were kept. */
  const replaceAll = useCallback((value: unknown): number => {
    const clean = sanitizeSaved(value);
    write(SAVED, JSON.stringify(clean));
    return clean.length;
  }, []);
  return { saved, save, remove, replaceAll };
}

function sanitizeRecents(raw: unknown): RecentView[] {
  if (!Array.isArray(raw)) return [];
  const out: RecentView[] = [];
  for (const r of raw.slice(0, 20)) {
    if (!r || typeof r !== "object") continue;
    const { id, name, place, href, at } = r as Record<string, unknown>;
    // Only same-site paths: this value is rendered as a link.
    if (typeof id !== "string" || typeof name !== "string" || typeof href !== "string" || !/^\/(s|check)(\/|\?|$)/.test(href)) continue;
    out.push({ id, name: name.slice(0, 80), place: typeof place === "string" ? place.slice(0, 120) : undefined, href, at: typeof at === "number" ? at : 0 });
  }
  return out;
}

export function useRecents() {
  const raw = useRaw(RECENT);
  const recents = useMemo(() => sanitizeRecents(parseJson(raw)), [raw]);
  const add = useCallback((entry: Omit<RecentView, "at">) => {
    write(RECENT, JSON.stringify(pushRecent(sanitizeRecents(parseJson(read(RECENT))), entry)));
  }, []);
  const clear = useCallback(() => write(RECENT, null), []);
  return { recents, add, clear };
}

export function usePrefs() {
  const raw = useRaw(PREFS);
  const prefs = useMemo(() => sanitizePrefs(parseJson(raw)), [raw]);
  const set = useCallback((patch: Partial<Prefs>) => {
    const next: Prefs = { ...sanitizePrefs(parseJson(read(PREFS))), ...patch };
    if (!next.notifyAt) delete next.notifyAt;
    write(PREFS, JSON.stringify(next));
  }, []);
  return { prefs, set };
}

const LOG = "hb:log";

/** The heat incident and decision log. */
export function useLog() {
  const raw = useRaw(LOG);
  const log = useMemo(() => sanitizeLog(parseJson(raw)), [raw]);
  const add = useCallback((e: NewEntry): boolean => {
    const cur = sanitizeLog(parseJson(read(LOG)));
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const next = addEntry(cur, e, Date.now(), id);
    return next !== cur && write(LOG, JSON.stringify(next));
  }, []);
  const remove = useCallback((id: string) => write(LOG, JSON.stringify(removeEntry(sanitizeLog(parseJson(read(LOG))), id))), []);
  const replaceAll = useCallback((value: unknown): number => {
    const clean = sanitizeLog(value);
    write(LOG, JSON.stringify(clean));
    return clean.length;
  }, []);
  return { log, add, remove, replaceAll };
}

/** Ticked checklist items for one school and day. */
export function useChecks(schoolId: string, date: string) {
  const key = checklistKey(schoolId, date);
  const raw = useRaw(key);
  const done = useMemo(() => {
    const v = parseJson(raw);
    return new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
  }, [raw]);
  const toggle = useCallback(
    (id: string) => {
      const cur = parseJson(read(key));
      const set = new Set(Array.isArray(cur) ? cur.filter((x): x is string => typeof x === "string") : []);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      write(key, JSON.stringify([...set]));
    },
    [key],
  );
  const reset = useCallback(() => write(key, null), [key]);
  return { done, toggle, reset };
}

/** Theme choice: "light" | "dark" | null (follow the system). */
export type Theme = "light" | "dark" | null;
const THEME = "hb:theme";

export function useTheme(): [Theme, (t: Theme) => void] {
  const raw = useRaw(THEME);
  const theme: Theme = raw === "light" || raw === "dark" ? raw : null;
  const set = useCallback((t: Theme) => {
    write(THEME, t);
    if (t) document.documentElement.dataset.theme = t;
    else delete document.documentElement.dataset.theme;
  }, []);
  return [theme, set];
}

/** Used by the notification check so one school only alerts once per day. */
export const notifiedKey = (id: string, date: string) => `hb:notified:${id}:${date}`;
export const readFlag = (key: string): boolean => read(key) === "1";
export const writeFlag = (key: string) => write(key, "1");

/** Raw access for the offline forecast copies (one entry per saved school). */
export const readText = (key: string): string | null => read(key);
export const writeText = (key: string, value: string | null): boolean => write(key, value);
