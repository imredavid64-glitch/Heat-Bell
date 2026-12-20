"use client";

import { checklistFor } from "@/lib/schoolSpec";
import { useChecks, useHydrated } from "@/lib/store";

/** A tick list for the day, saved in this browser per school and date. */
export function Checklist({ schoolId, date, level }: { schoolId: string; date: string; level: number }) {
  const items = checklistFor(level);
  const { done, toggle, reset } = useChecks(schoolId, date);
  const hydrated = useHydrated();
  const count = items.filter((i) => done.has(i.id)).length;
  const pct = items.length ? Math.round((count / items.length) * 100) : 0;
  return (
    <section className="card noprint" aria-labelledby="checklist">
      <div className="sectionhead">
        <h2 id="checklist" style={{ margin: 0 }}>
          Today&apos;s checklist
        </h2>
        <span className="muted small">{hydrated ? `${count} of ${items.length} done` : ""}</span>
      </div>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Checklist progress">
        <i style={{ width: `${pct}%` }} />
      </div>
      <ul className="checks">
        {items.map((i) => (
          <li key={i.id}>
            <label>
              <input type="checkbox" checked={done.has(i.id)} onChange={() => toggle(i.id)} />
              <span>{i.text}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="muted small" style={{ marginBottom: 0 }}>
        General good practice, not an official protocol. Ticks are saved in this browser for this school and day.{" "}
        {count > 0 && (
          <button type="button" className="btn ghost small" onClick={reset}>
            Clear ticks
          </button>
        )}
      </p>
    </section>
  );
}
