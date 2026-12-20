"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LevelPill, cap } from "@/components/LevelPill";
import { useOnline } from "@/components/PwaSupport";
import { useToast } from "@/components/Toast";
import { LANGS, LANG_NAMES, isLang } from "@/lib/i18n/alerts";
import { LEVEL_NAMES } from "@/lib/heat/types";
import { coversToday, formatAge, isStale, parseSnapshot, snapshotKey } from "@/lib/offline";
import { outlook, summarizeFleet, weekdayShort } from "@/lib/outlook";
import { apiQuery, pageHref, weekHref, type SavedSchool } from "@/lib/schoolSpec";
import { notifiedKey, readFlag, readText, useHydrated, usePrefs, useSaved, writeFlag, writeText } from "@/lib/store";

interface DayLite {
  date: string;
  plan: { peakLevel: number; headline: string };
}
/** "cached" means the network failed and this is the copy saved on this device, taken at `at`. */
type State = { status: "loading" } | { status: "error" } | { status: "ok"; days: DayLite[]; at: number; cached: boolean };

const isDay = (d: unknown): d is DayLite => {
  if (!d || typeof d !== "object") return false;
  const { date, plan } = d as { date?: unknown; plan?: { peakLevel?: unknown; headline?: unknown } };
  return typeof date === "string" && !!plan && typeof plan.peakLevel === "number" && plan.peakLevel >= 0 && plan.peakLevel <= 4 && typeof plan.headline === "string";
};

function loadSnapshot(id: string) {
  const raw = readText(snapshotKey(id));
  if (!raw) return null;
  try {
    return parseSnapshot(JSON.parse(raw), Date.now(), isDay);
  } catch {
    return null;
  }
}

const localDate = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Every saved school with today's level, worst first. Data is fetched per school; the list itself lives in this browser. */
export function SavedDashboard() {
  const hydrated = useHydrated();
  const { saved, remove, replaceAll } = useSaved();
  const { prefs, set } = usePrefs();
  const [toast, show] = useToast();
  const [states, setStates] = useState<Record<string, State>>({});
  const requested = useRef(new Set<string>());
  const online = useOnline();
  const [now, setNow] = useState(() => Date.now());
  const [tick, setTick] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    for (const s of saved) {
      if (requested.current.has(s.id)) continue;
      requested.current.add(s.id);
      // Keep showing a saved copy while a refresh is under way, so the card never blanks out.
      setStates((m) => (m[s.id]?.status === "ok" ? m : { ...m, [s.id]: { status: "loading" } }));
      fetch(`/api/forecast?${apiQuery(s)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad status"))))
        .then((j: { days: DayLite[] }) => {
          if (!Array.isArray(j.days) || !j.days.every(isDay)) throw new Error("bad body");
          const at = Date.now();
          writeText(snapshotKey(s.id), JSON.stringify({ at, days: j.days }));
          setStates((m) => ({ ...m, [s.id]: { status: "ok", days: j.days, at, cached: false } }));
        })
        .catch(() => {
          requested.current.delete(s.id);
          const snap = loadSnapshot(s.id);
          setStates((m) => (snap ? { ...m, [s.id]: { status: "ok", days: snap.days, at: snap.at, cached: true } } : { ...m, [s.id]: { status: "error" } }));
        });
    }
  }, [saved, tick]);

  // Back online: refetch anything that is showing a saved copy or an error.
  useEffect(() => {
    if (!online) return;
    let again = false;
    for (const s of saved) {
      const st = states[s.id];
      if (st && (st.status === "error" || (st.status === "ok" && st.cached)) && !requested.current.has(s.id)) again = true;
    }
    if (again) setTick((t) => t + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  // Keep "updated 12 min ago" honest while the page stays open.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  // Browser notification, once per school per day, only while this page is open.
  useEffect(() => {
    const at = prefs.notifyAt ?? 0;
    if (!at || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    for (const s of saved) {
      const st = states[s.id];
      const today = st?.status === "ok" ? st.days[0] : undefined;
      if (!today || (st?.status === "ok" && st.cached) || today.plan.peakLevel < at) continue;
      const key = notifiedKey(s.id, today.date);
      if (readFlag(key)) continue;
      writeFlag(key);
      try {
        new Notification(`${s.name}: ${cap(LEVEL_NAMES[today.plan.peakLevel as 0 | 1 | 2 | 3 | 4])} heat risk`, { body: today.plan.headline });
      } catch {
        /* some browsers only allow notifications from a service worker */
      }
    }
  }, [states, saved, prefs.notifyAt]);

  const level = (s: SavedSchool) => {
    const st = states[s.id];
    return st?.status === "ok" && st.days[0] ? st.days[0].plan.peakLevel : -1;
  };
  const sorted = [...saved].sort((a, b) => level(b) - level(a) || b.savedAt - a.savedAt);
  const fleet = summarizeFleet(saved.map((s) => ({ id: s.id, name: s.name, level: level(s) < 0 ? null : level(s) })));

  async function setNotify(v: number) {
    if (v > 0) {
      if (typeof Notification === "undefined") {
        show("This browser does not support notifications");
        return;
      }
      const p = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
      if (p !== "granted") {
        show("Notifications were not allowed in the browser");
        return;
      }
    }
    set({ notifyAt: v });
    show(v ? "Alerts on while this page is open" : "Alerts off");
  }

  function exportList() {
    const blob = new Blob([JSON.stringify({ app: "heat-bell", version: 1, schools: saved }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "heat-bell-schools.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importFile(f: File | undefined) {
    if (!f) return;
    try {
      const j = JSON.parse(await f.text()) as unknown;
      const list = Array.isArray(j) ? j : (j as { schools?: unknown })?.schools;
      const n = replaceAll(list);
      requested.current.clear();
      show(n ? `Imported ${n} school${n === 1 ? "" : "s"}` : "No usable schools in that file");
    } catch {
      show("That file is not a Heat Bell export");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  if (!hydrated) return <p className="muted">Loading your schools…</p>;

  return (
    <>
      {saved.length === 0 ? (
        <div className="empty">
          <p>
            <strong>No saved schools yet.</strong>
          </p>
          <p>
            Open any school and press <strong>☆ Save school</strong>. It is kept in this browser only. Or <Link href="/build">build a school day</Link>{" "}
            with your own timetable.
          </p>
        </div>
      ) : (
        <>
        <section className="tiles" aria-label="Summary of saved schools">
          <div className="tile">
            <div className="k">Saved schools</div>
            <div className="v">{saved.length}</div>
          </div>
          <div className="tile" style={{ borderLeft: "0.3rem solid var(--l" + (fleet.needAction ? 2 : 0) + ")" }}>
            <div className="k">At high risk or worse today</div>
            <div className="v">
              {fleet.needAction}
              {fleet.unknown > 0 && <small> · {fleet.unknown} not loaded</small>}
            </div>
          </div>
          <div className="tile">
            <div className="k">Highest risk today</div>
            <div className="v" style={{ fontSize: "1.05rem" }}>
              {fleet.worst ? (
                <>
                  <LevelPill level={fleet.worst.level as number} /> <span className="small">{fleet.worst.name}</span>
                </>
              ) : (
                <span className="muted">Checking…</span>
              )}
            </div>
          </div>
        </section>
        <div className="grid">
          {sorted.map((s) => {
            const st = states[s.id];
            const today = st?.status === "ok" ? st.days[0] : undefined;
            return (
              <div key={s.id} className="schoolcard" style={{ ["--lv" as string]: `var(--l${today ? today.plan.peakLevel : 0})` }}>
                <Link href={pageHref(s)} style={{ textDecoration: "none", color: "inherit" }}>
                  <strong>{s.name}</strong>
                  <div className="muted small">{s.place ?? `${s.lat.toFixed(2)}, ${s.lon.toFixed(2)}`}</div>
                  <div style={{ marginTop: ".4rem" }}>
                    {today ? (
                      <>
                        <LevelPill level={today.plan.peakLevel} /> <span className="small">{today.plan.headline}</span>
                      </>
                    ) : st?.status === "error" ? (
                      <span className="small">Forecast unavailable right now</span>
                    ) : (
                      <span className="muted small">Checking today…</span>
                    )}
                  </div>
                </Link>
                {st?.status === "ok" && <WeekStrip days={st.days} />}
                <p className="small" style={{ margin: ".4rem 0 0" }}>
                  <Link href={weekHref(s)}>Printable week plan</Link>
                </p>
                {st?.status === "ok" && <Freshness at={st.at} cached={st.cached} now={now} firstDay={st.days[0]?.date} />}
                <button type="button" className="btn ghost small" style={{ marginTop: ".5rem" }} onClick={() => remove(s.id)} aria-label={`Remove ${s.name}`}>
                  Remove
                </button>
              </div>
            );
          })}
        </div>
        </>
      )}

      <section className="card" aria-labelledby="tools">
        <h2 id="tools" style={{ marginTop: 0 }}>
          Alerts and backup
        </h2>
        <div className="row">
          <div className="field">
            <label htmlFor="notify">Browser alert when a saved school reaches</label>
            <select id="notify" value={prefs.notifyAt ?? 0} onChange={(e) => setNotify(Number(e.target.value))}>
              <option value={0}>Off</option>
              <option value={2}>High or worse</option>
              <option value={3}>Severe or worse</option>
              <option value={4}>Extreme only</option>
            </select>
          </div>
        </div>
        <div className="row">
          <div className="field">
            <label htmlFor="deflang">Open school pages in</label>
            <select
              id="deflang"
              value={prefs.lang ?? ""}
              onChange={(e) => {
                if (isLang(e.target.value)) set({ lang: e.target.value });
                else set({ lang: undefined });
              }}
            >
              <option value="">The school&apos;s local language</option>
              {LANGS.map((l) => (
                <option key={l} value={l}>
                  {LANG_NAMES[l]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p className="muted small">
          Alerts only fire while this page is open in a browser tab, once per school per day. There is no server pushing messages, and nothing leaves your device.
        </p>
        <div className="row">
          <button type="button" className="btn ghost small" onClick={exportList} disabled={saved.length === 0}>
            Export list (JSON)
          </button>
          <label className="btn ghost small" style={{ cursor: "pointer" }}>
            Import list
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => importFile(e.target.files?.[0])} />
          </label>
        </div>
        <p className="muted small" style={{ marginBottom: 0 }}>
          Your list is stored in this browser&apos;s localStorage. Clearing site data removes it, so export a copy to move it to another device. Importing replaces the current list.
        </p>
      </section>
      {toast}
    </>
  );
}

/** When this plan was fetched, and a warning when it is a saved copy that may no longer be right. */
function Freshness({ at, cached, now, firstDay }: { at: number; cached: boolean; now: number; firstDay?: string }) {
  const old = isStale(at, now);
  const wrongDay = cached && firstDay != null && !coversToday(firstDay, localDate());
  return (
    <p className={`small ${cached && (old || wrongDay) ? "stale" : "muted"}`} style={{ margin: ".4rem 0 0" }}>
      {cached ? "Saved copy" : "Updated"} {formatAge(now - at)}
      {cached && wrongDay ? ". This plan is for an earlier day, reconnect to refresh." : cached && old ? ". May be out of date, reconnect to refresh." : cached ? ". Offline, showing the last forecast." : ""}
    </p>
  );
}

/** Five days of peak risk as coloured, labelled cells, with the calmest day called out. */
function WeekStrip({ days }: { days: DayLite[] }) {
  const o = outlook(days.map((d) => ({ date: d.date, peakLevel: d.plan.peakLevel })));
  if (!o) return null;
  return (
    <div style={{ marginTop: ".6rem" }}>
      <ol className="week" aria-label="Peak risk for the next days">
        {days.map((d) => (
          <li key={d.date} className={`lv${d.plan.peakLevel}`} title={`${d.date}: ${LEVEL_NAMES[d.plan.peakLevel as 0 | 1 | 2 | 3 | 4]}`}>
            <span>{weekdayShort(d.date)}</span>
            <b>{LEVEL_NAMES[d.plan.peakLevel as 0 | 1 | 2 | 3 | 4].slice(0, 3)}</b>
          </li>
        ))}
      </ol>
      <p className="muted small" style={{ margin: ".3rem 0 0" }}>
        {o.flat ? "Same peak risk all days." : `Calmest day: ${weekdayShort(o.best.date)} ${o.best.date.slice(5)} (${LEVEL_NAMES[o.best.peakLevel as 0 | 1 | 2 | 3 | 4]}).`}
      </p>
    </div>
  );
}
