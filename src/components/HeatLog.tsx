"use client";

import { useEffect, useRef, useState } from "react";
import { LevelPill } from "@/components/LevelPill";
import { useToast } from "@/components/Toast";
import { KIND_LABELS, LOG_KINDS, countByKind, isDate, isKind, toCsv, type LogKind } from "@/lib/heatlog";
import { useHydrated, useLog, useSaved } from "@/lib/store";

interface Props {
  /** Optional prefill, from a link on a school page. */
  school?: string;
  date?: string;
  level?: number;
}

function download(name: string, type: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Write down what the school did on a hot day. Stays in this browser; export to share. */
export function HeatLog({ school: school0, date: date0, level: level0 }: Props) {
  const hydrated = useHydrated();
  const { log, add, remove, replaceAll } = useLog();
  const { saved } = useSaved();
  const [toast, show] = useToast();
  const [school, setSchool] = useState(school0 ?? "");
  const [date, setDate] = useState(isDate(date0) ? date0 : "");
  const [kind, setKind] = useState<LogKind>("pe-moved");
  const [level, setLevel] = useState<string>(level0 != null && level0 >= 0 && level0 <= 4 ? String(level0) : "");
  const [note, setNote] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // Today's date depends on the viewer's clock, so it is filled in after hydration.
  useEffect(() => {
    setDate((d) => d || todayLocal());
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const ok = add({ date, school, kind, note, level: level === "" ? null : Number(level) });
    if (ok) {
      setNote("");
      show("Saved to the log");
    } else show("Could not save. Check the school name and date");
  }

  async function importFile(f: File | undefined) {
    if (!f) return;
    try {
      const j = JSON.parse(await f.text()) as unknown;
      const list = Array.isArray(j) ? j : (j as { entries?: unknown })?.entries;
      const n = replaceAll(list);
      show(n ? `Imported ${n} entr${n === 1 ? "y" : "ies"}` : "No usable entries in that file");
    } catch {
      show("That file is not a Heat Bell log");
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  if (!hydrated) return <p className="muted">Loading the log…</p>;

  const counts = countByKind(log);
  const names = [...new Set([...saved.map((s) => s.name), ...log.map((l) => l.school)])];

  return (
    <>
      <form className="card" onSubmit={submit} aria-labelledby="newentry">
        <h2 id="newentry" style={{ marginTop: 0 }}>
          Add an entry
        </h2>
        <div className="fields">
          <div className="field">
            <label htmlFor="lg-school">School</label>
            <input id="lg-school" list="lg-names" value={school} onChange={(e) => setSchool(e.target.value)} maxLength={80} required />
            <datalist id="lg-names">
              {names.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
          </div>
          <div className="field">
            <label htmlFor="lg-date">School day</label>
            <input id="lg-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="lg-kind">What happened</label>
            <select id="lg-kind" value={kind} onChange={(e) => isKind(e.target.value) && setKind(e.target.value)}>
              {LOG_KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="lg-level">Heat Bell level that day</label>
            <select id="lg-level" value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="">Not recorded</option>
              <option value="0">Low</option>
              <option value="1">Moderate</option>
              <option value="2">High</option>
              <option value="3">Severe</option>
              <option value="4">Extreme</option>
            </select>
          </div>
        </div>
        <div className="field" style={{ marginTop: ".75rem" }}>
          <label htmlFor="lg-note">Note (optional)</label>
          <textarea id="lg-note" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
        <p className="muted small">
          Do not write student names or health details here. Say what happened, not who. The log lives in this browser only.
        </p>
        <button type="submit">Add to log</button>
      </form>

      <section className="card" aria-labelledby="entries">
        <div className="sectionhead">
          <h2 id="entries" style={{ margin: 0 }}>
            Log ({log.length})
          </h2>
          <div className="row">
            <button type="button" className="btn ghost small" disabled={log.length === 0} onClick={() => download("heat-bell-log.csv", "text/csv", toCsv(log))}>
              Export CSV
            </button>
            <button
              type="button"
              className="btn ghost small"
              disabled={log.length === 0}
              onClick={() => download("heat-bell-log.json", "application/json", JSON.stringify({ app: "heat-bell-log", version: 1, entries: log }, null, 2))}
            >
              Backup (JSON)
            </button>
            <label className="btn ghost small" style={{ cursor: "pointer" }}>
              Restore
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => importFile(e.target.files?.[0])} />
            </label>
          </div>
        </div>
        {log.length === 0 ? (
          <p className="empty">Nothing logged yet.</p>
        ) : (
          <>
            <p className="muted small">
              {LOG_KINDS.filter((k) => counts[k] > 0)
                .map((k) => `${counts[k]} × ${KIND_LABELS[k].toLowerCase()}`)
                .join(" · ")}
            </p>
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    <th>Day</th>
                    <th>School</th>
                    <th>What happened</th>
                    <th>Level</th>
                    <th>Note</th>
                    <th>
                      <span className="sr-only">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {log.map((e) => (
                    <tr key={e.id}>
                      <td>{e.date}</td>
                      <td>{e.school}</td>
                      <td>{KIND_LABELS[e.kind]}</td>
                      <td>{e.level == null ? <span className="muted">–</span> : <LevelPill level={e.level} />}</td>
                      <td>{e.note}</td>
                      <td>
                        <button type="button" className="btn ghost small" onClick={() => remove(e.id)} aria-label={`Remove entry for ${e.school} on ${e.date}`}>
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="muted small" style={{ marginBottom: 0 }}>
          Restoring replaces the current log. Clearing site data removes it, so export a copy now and then.
        </p>
      </section>
      {toast}
    </>
  );
}
