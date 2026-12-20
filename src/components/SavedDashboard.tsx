"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LevelPill, cap } from "@/components/LevelPill";
import { useToast } from "@/components/Toast";
import { LEVEL_NAMES } from "@/lib/heat/types";
import { apiQuery, pageHref, type SavedSchool } from "@/lib/schoolSpec";
import { notifiedKey, readFlag, useHydrated, usePrefs, useSaved, writeFlag } from "@/lib/store";

interface DayLite {
  date: string;
  plan: { peakLevel: number; headline: string };
}
type State = { status: "loading" } | { status: "error" } | { status: "ok"; days: DayLite[] };

/** Every saved school with today's level, worst first. Data is fetched per school; the list itself lives in this browser. */
export function SavedDashboard() {
  const hydrated = useHydrated();
  const { saved, remove, replaceAll } = useSaved();
  const { prefs, set } = usePrefs();
  const [toast, show] = useToast();
  const [states, setStates] = useState<Record<string, State>>({});
  const requested = useRef(new Set<string>());
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    for (const s of saved) {
      if (requested.current.has(s.id)) continue;
      requested.current.add(s.id);
      setStates((m) => ({ ...m, [s.id]: { status: "loading" } }));
      fetch(`/api/forecast?${apiQuery(s)}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad status"))))
        .then((j: { days: DayLite[] }) => setStates((m) => ({ ...m, [s.id]: { status: "ok", days: j.days } })))
        .catch(() => {
          requested.current.delete(s.id);
          setStates((m) => ({ ...m, [s.id]: { status: "error" } }));
        });
    }
  }, [saved]);

  // Browser notification, once per school per day, only while this page is open.
  useEffect(() => {
    const at = prefs.notifyAt ?? 0;
    if (!at || typeof Notification === "undefined" || Notification.permission !== "granted") return;
    for (const s of saved) {
      const st = states[s.id];
      const today = st?.status === "ok" ? st.days[0] : undefined;
      if (!today || today.plan.peakLevel < at) continue;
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
                <button type="button" className="btn ghost small" style={{ marginTop: ".5rem" }} onClick={() => remove(s.id)} aria-label={`Remove ${s.name}`}>
                  Remove
                </button>
              </div>
            );
          })}
        </div>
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
