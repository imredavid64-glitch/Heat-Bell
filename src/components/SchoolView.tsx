import Link from "next/link";
import { Checklist } from "@/components/Checklist";
import { LangMemory } from "@/components/LangMemory";
import { LevelPill, cap } from "@/components/LevelPill";
import { PrintButton } from "@/components/PrintButton";
import { SaveButton } from "@/components/SaveButton";
import { ShareBar } from "@/components/ShareBar";
import { Timeline } from "@/components/Timeline";
import { TrackView } from "@/components/TrackView";
import { WhatIf } from "@/components/WhatIf";
import { LANGS, LANG_NAMES, alertToText, renderAlert, type Lang } from "@/lib/i18n/alerts";
import { getPack } from "@/lib/heat/rules";
import { toMin } from "@/lib/heat/recommend";
import { LEVEL_NAMES } from "@/lib/heat/types";
import { specId, specParams, weekHref, type SchoolSpec } from "@/lib/schoolSpec";
import type { DayResult } from "@/lib/service";

export { LevelPill };

interface Props {
  spec: SchoolSpec;
  days: DayResult[];
  day: string;
  lang: Lang;
  /** Archived data (the replay): do not offer save, edit or recent-history for it. */
  archived?: boolean;
  /** Builds a link to this same view with some query parameters changed. */
  href: (changes: { day?: string; lang?: Lang }) => string;
}

export function SchoolView({ spec, days, day, lang, href, archived }: Props) {
  const school = spec.profile;
  const current = days.find((d) => d.date === day) ?? days[0];
  if (!current) {
    return <p className="card">No hourly data came back for this place. Try again in a minute.</p>;
  }
  const pack = getPack(spec.cc);
  const { plan, hours } = current;
  const alert = renderAlert(plan, lang);
  const schoolHours = hours.filter((h) => h.hour * 60 < toMin(school.end) && (h.hour + 1) * 60 > toMin(school.start));
  const basis = schoolHours.length ? schoolHours : hours;
  const peakSun = basis.reduce((a, h) => (h.wbgtSunC > a.wbgtSunC ? h : a), basis[0]);
  const maxHi = Math.max(...basis.map((h) => h.heatIndexC));
  const aqis = basis.map((h) => h.aqi).filter((a): a is number => a != null);
  const maxAqi = aqis.length ? Math.max(...aqis) : null;
  const slotHours = hours.map((h) => ({ hour: h.hour, level: h.level, wbgtSunC: h.wbgtSunC, aqi: h.aqi }));
  const firstOutdoor = school.outdoorPeriods.find((p) => p.vigorous) ?? school.outdoorPeriods[0];
  const here = href({});
  const shareTitle = `${spec.name}: ${cap(LEVEL_NAMES[plan.peakLevel])} heat risk on ${plan.date}`;

  return (
    <>
      {!archived && <TrackView spec={spec} />}
      {!archived && <LangMemory lang={lang} />}
      <div className="sectionhead">
        <div>
          <h1 style={{ marginBottom: ".2rem" }}>{school.name}</h1>
          <p className="muted" style={{ margin: 0 }}>
            {spec.place ? `${spec.place} · ` : ""}School day {school.start}–{school.end} ·{" "}
            {school.cooledClassrooms ? "air-conditioned classrooms" : "classrooms without cooling"} · rules: {pack.name}
          </p>
        </div>
        {!archived && (
          <div className="row noprint">
            <SaveButton spec={spec} />
            <Link className="btn ghost small" href={`/build?${specParams(spec).toString()}`}>
              Edit school day
            </Link>
            <Link className="btn ghost small" href={`/log?school=${encodeURIComponent(school.name)}&date=${plan.date}&level=${plan.peakLevel}`}>
              Log this day
            </Link>
            <Link className="btn ghost small" href={weekHref(spec, lang)}>
              Week planner
            </Link>
          </div>
        )}
      </div>

      <nav className="tabs noprint" aria-label="Day">
        {days.map((d) => (
          <Link key={d.date} href={href({ day: d.date })} aria-current={d.date === current.date}>
            {d.date.slice(5)} · {cap(LEVEL_NAMES[d.plan.peakLevel])}
          </Link>
        ))}
      </nav>

      <section className={`banner b${plan.peakLevel}`} aria-live="polite">
        <p style={{ margin: 0 }}>
          <LevelPill level={plan.peakLevel} /> <span className="muted">{plan.date}</span>
        </p>
        <h2 lang={lang} style={{ margin: ".3rem 0 0", fontSize: "1.5rem" }}>
          {alert.headline}
        </h2>
        {lang !== "en" && <p className="muted">{plan.headline}</p>}
      </section>

      <div className="tiles" aria-label="Key numbers for school hours">
        <div className="tile">
          <div className="k">Peak outdoor heat (WBGT)</div>
          <div className="v">
            {peakSun.wbgtSunC.toFixed(1)}
            <small> °C</small>
          </div>
        </div>
        <div className="tile">
          <div className="k">Hottest hour</div>
          <div className="v">{peakSun.time.slice(11)}</div>
        </div>
        <div className="tile">
          <div className="k">Max heat index</div>
          <div className="v">
            {maxHi.toFixed(0)}
            <small> °C</small>
          </div>
        </div>
        <div className="tile">
          <div className="k">Worst air quality (AQI)</div>
          <div className="v">{maxAqi ?? "n/a"}</div>
        </div>
      </div>

      <nav className="tabs noprint" aria-label="Alert language">
        {LANGS.map((l) => (
          <Link key={l} href={href({ lang: l })} aria-current={l === lang}>
            {LANG_NAMES[l]}
          </Link>
        ))}
      </nav>

      <section className="card" aria-labelledby="do">
        <h2 id="do" style={{ marginTop: 0 }}>
          What to change today
        </h2>
        {plan.actions.length === 0 ? (
          <p lang={lang}>{alert.headline}</p>
        ) : (
          <ul className="actions">
            {plan.actions.map((a, i) => (
              <li key={i}>
                <div lang={lang}>
                  <LevelPill level={a.severity} /> {alert.lines[i]}
                </div>
                <div className="why">Why: {a.why}</div>
              </li>
            ))}
          </ul>
        )}
        {lang !== "en" && (
          <p className="muted small">
            Non-English text is built from fixed templates so numbers and times cannot change. It is a machine draft and should be
            reviewed by a native speaker before wider use.
          </p>
        )}
      </section>

      <WhatIf hours={slotHours} start={school.start} end={school.end} defaultStart={firstOutdoor?.start} />

      <section className="card" aria-labelledby="tl">
        <h2 id="tl" style={{ marginTop: 0 }}>
          Hour by hour
        </h2>
        <Timeline hours={hours} school={school} />
        <details style={{ marginTop: ".5rem" }}>
          <summary>Numbers behind it (school hours)</summary>
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th>Hour</th>
                  <th>Temp °C</th>
                  <th>RH %</th>
                  <th>Heat index °C</th>
                  <th>WBGT shade °C</th>
                  <th>WBGT sun °C</th>
                  <th>AQI</th>
                  <th>Level</th>
                </tr>
              </thead>
              <tbody>
                {schoolHours.map((h) => (
                  <tr key={h.time}>
                    <td>{h.time.slice(11)}</td>
                    <td>{h.tempC.toFixed(1)}</td>
                    <td>{Math.round(h.rh)}</td>
                    <td>{h.heatIndexC.toFixed(1)}</td>
                    <td>{h.wbgtShadeC.toFixed(1)}</td>
                    <td>{h.wbgtSunC.toFixed(1)}</td>
                    <td>{h.aqi ?? "n/a"}</td>
                    <td>
                      <LevelPill level={h.level} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <Checklist schoolId={specId(spec)} date={plan.date} level={plan.peakLevel} />

      {pack.referenceTriggers.length > 0 && (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Compared with the official rule</h2>
          {pack.referenceTriggers.map((t) => {
            const max = Math.max(...basis.map((h) => h.tempC));
            const hit = plan.referenceTriggersHit.includes(t);
            return (
              <p key={t.label}>
                {t.label}: closes or acts at {t.tempC} °C air temperature. Today&apos;s school-hours maximum is{" "}
                <strong>{max.toFixed(1)} °C</strong> ({hit ? "trigger reached" : "trigger not reached"}).{" "}
                {!hit && plan.peakLevel >= 2 && (
                  <>
                    Heat Bell still rates the day <strong>{LEVEL_NAMES[plan.peakLevel]}</strong> because humidity and sun raise the heat load that a
                    single air-temperature number misses.
                  </>
                )}{" "}
                <span className="muted">Source: {t.source}</span>
              </p>
            );
          })}
        </section>
      )}

      <section className="card" aria-labelledby="notice">
        <h2 id="notice" style={{ marginTop: 0 }}>
          Notice to send home
        </h2>
        <pre className="notice" lang={lang}>
          {alertToText(plan, lang, school.name)}
        </pre>
        <div className="row noprint">
          <PrintButton label="Print this notice" />
          <ShareBar title={shareTitle} text={`${shareTitle}. ${alert.headline} ${here}`} />
        </div>
      </section>
    </>
  );
}
