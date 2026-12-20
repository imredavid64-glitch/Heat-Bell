"use client";

import Link from "next/link";
import { useHydrated, useRecents, useSaved } from "@/lib/store";
import { pageHref } from "@/lib/schoolSpec";

/** Saved and recently viewed schools from this browser. Renders nothing until there is something to show. */
export function RecentList() {
  const hydrated = useHydrated();
  const { saved } = useSaved();
  const { recents, clear } = useRecents();
  if (!hydrated) return null;
  const savedIds = new Set(saved.map((s) => s.id));
  const recent = recents.filter((r) => !savedIds.has(r.id));
  if (saved.length === 0 && recent.length === 0) return null;
  return (
    <section className="card" aria-labelledby="yours">
      <div className="sectionhead">
        <h2 id="yours" style={{ margin: 0 }}>
          Your schools
        </h2>
        <Link href="/my">Open dashboard</Link>
      </div>
      <div className="row" style={{ marginTop: ".6rem" }}>
        {saved.slice(0, 8).map((s) => (
          <Link key={s.id} className="chip" href={pageHref(s)}>
            <span aria-hidden="true">★</span> {s.name}
          </Link>
        ))}
        {recent.map((r) => (
          <Link key={r.id} className="chip" href={r.href}>
            {r.name}
          </Link>
        ))}
        {recent.length > 0 && (
          <button type="button" className="btn ghost small" onClick={clear}>
            Clear recent
          </button>
        )}
      </div>
    </section>
  );
}
