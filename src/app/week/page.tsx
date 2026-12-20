import type { Metadata } from "next";
import Link from "next/link";
import { LevelPill, cap } from "@/components/LevelPill";
import { PrintButton } from "@/components/PrintButton";
import { findSeed } from "@/data/schools";
import { fetchForecast } from "@/lib/data/openmeteo";
import { getPack } from "@/lib/heat/rules";
import { LEVEL_NAMES } from "@/lib/heat/types";
import { LANGS, LANG_NAMES, alertToText, renderHeadline } from "@/lib/i18n/alerts";
import { weekdayShort } from "@/lib/outlook";
import { defaultLang } from "@/lib/profile";
import { langParam, one, type SP } from "@/lib/query";
import { pageHref, parseSpec, specFromSeed, specParams } from "@/lib/schoolSpec";
import { plansFromPoints } from "@/lib/service";
import { weekPlan, type PlanSlot } from "@/lib/weekplan";

export const metadata: Metadata = { title: "Week planner" };

function slotText(s: PlanSlot) {
  if (!s.best) return "No slot this long fits in the school day";
  const best = `${s.best.start}–${s.best.end}`;
  if (!s.scheduled) return `Best time: ${best}`;
  if (!s.move) return `Keep ${s.scheduled.start}–${s.scheduled.end}`;
  return `Move ${s.scheduled.start}–${s.scheduled.end} to ${best}`;
}

export default async function WeekPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const seed = findSeed(one(sp.school) ?? "");
  const spec = seed ? specFromSeed(seed) : parseSpec(sp);
  if (!spec) {
    return (
      <section className="card">
        <h1>Missing or invalid location</h1>
        <p>
          Open a school from the <Link href="/">search box</Link> or <Link href="/my">My schools</Link>, then choose Week planner.
        </p>
      </section>
    );
  }

  let days;
  try {
    days = plansFromPoints(spec.profile, await fetchForecast(spec.lat, spec.lon, 5), spec.cc);
  } catch {
    return (
      <section className="card">
        <h1>{spec.name}</h1>
        <p>The forecast service is not answering right now. Try again in a minute.</p>
      </section>
    );
  }
  if (days.length === 0) return <p className="card">No hourly data came back for this place. Try again in a minute.</p>;

  const lang = langParam(sp.lang, seed ? seed.lang : defaultLang(spec.cc));
  const school = spec.profile;
  const pack = getPack(spec.cc);
  const week = weekPlan(
    school,
    days.map((d) => ({
      date: d.date,
      peakLevel: d.plan.peakLevel,
      hours: d.hours.map((h) => ({ hour: h.hour, level: h.level, wbgtSunC: h.wbgtSunC, aqi: h.aqi })),
    })),
  );
  // The notice to send home covers the day that needs the most action (the earliest one on a tie).
  const worst = days.reduce((a, d) => (d.plan.peakLevel > a.plan.peakLevel ? d : a), days[0]);
  const langHref = (l: string) => {
    const q = spec.seedId ? new URLSearchParams({ school: spec.seedId }) : specParams(spec);
    q.set("lang", l);
    return `/week?${q.toString()}`;
  };

  return (
    <>
      <div className="sectionhead">
        <div>
          <h1 style={{ marginBottom: ".2rem" }}>Week planner</h1>
          <p className="muted" style={{ margin: 0 }}>
            {school.name}
            {spec.place ? `, ${spec.place}` : ""} · {days[0].date} to {days[days.length - 1].date} · school day {school.start}–{school.end} · rules:{" "}
            {pack.name}
          </p>
        </div>
        <div className="row noprint">
          <PrintButton label="Print this page" />
          <Link className="btn ghost small" href={pageHref(spec, { lang })}>
            Back to today
          </Link>
        </div>
      </div>

      <nav className="tabs noprint" aria-label="Notice language">
        {LANGS.map((l) => (
          <Link key={l} href={langHref(l)} aria-current={l === lang}>
            {LANG_NAMES[l]}
          </Link>
        ))}
      </nav>

      <section className="card planner" aria-label="Five day outlook">
        <div className="tablewrap">
          <table>
            <thead>
              <tr>
                <th>Day</th>
                <th>Risk</th>
                {week[0].slots.map((s) => (
                  <th key={s.name}>
                    {s.name}{" "}
                    <span className="muted small">
                      ({s.minutes} min{s.vigorous ? ", vigorous" : ""})
                    </span>
                  </th>
                ))}
                <th lang={lang}>{LANG_NAMES[lang]}</th>
              </tr>
            </thead>
            <tbody>
              {week.map((w, i) => (
                <tr key={w.date}>
                  <th scope="row">
                    {weekdayShort(w.date)} <span className="muted small">{w.date.slice(5)}</span>
                  </th>
                  <td>
                    <LevelPill level={w.peakLevel} />
                  </td>
                  {w.slots.map((s) => (
                    <td key={s.name}>
                      <strong>{slotText(s)}</strong>
                      {s.best && (
                        <div className="muted small">
                          {cap(LEVEL_NAMES[s.best.level])} · outdoor WBGT {s.best.wbgtSunC.toFixed(1)} °C
                          {s.best.aqi != null ? ` · AQI ${s.best.aqi}` : ""}
                        </div>
                      )}
                    </td>
                  ))}
                  <td lang={lang}>{renderHeadline(days[i].plan, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!school.outdoorPeriods.length && (
          <p className="muted small">This school has no outdoor periods set, so the times above are suggestions for a typical PE lesson and recess.</p>
        )}
        <p className="muted small" style={{ marginBottom: 0 }}>
          Best time means the lowest heat and air-quality level inside the school day for a slot of the same length, then the lowest outdoor WBGT, then
          the earliest. Forecasts change, so check the day itself. Non-English text is built from fixed templates and is a machine draft that a native
          speaker should review.
        </p>
      </section>

      <section className="card planner" aria-labelledby="wk-notice">
        <h2 id="wk-notice" style={{ marginTop: 0 }}>
          Notice to send home ({worst.date}, {LEVEL_NAMES[worst.plan.peakLevel]})
        </h2>
        <pre className="notice" lang={lang}>
          {alertToText(worst.plan, lang, school.name)}
        </pre>
      </section>
    </>
  );
}
