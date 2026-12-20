import Link from "next/link";
import { Timeline } from "@/components/Timeline";
import { PrintButton } from "@/components/PrintButton";
import { LANGS, LANG_NAMES, alertToText, renderAlert, type Lang } from "@/lib/i18n/alerts";
import { getPack } from "@/lib/heat/rules";
import { toMin } from "@/lib/heat/recommend";
import { LEVEL_NAMES, type SchoolProfile } from "@/lib/heat/types";
import type { DayResult } from "@/lib/service";

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export function LevelPill({ level }: { level: number }) {
  return <span className={`pill lv${level}`}>{cap(LEVEL_NAMES[level as 0 | 1 | 2 | 3 | 4])}</span>;
}

interface Props {
  school: SchoolProfile;
  countryCode?: string;
  days: DayResult[];
  day: string;
  lang: Lang;
  /** Builds a link to this same view with some query parameters changed. */
  href: (changes: { day?: string; lang?: Lang }) => string;
  place?: string;
}

export function SchoolView({ school, countryCode, days, day, lang, href, place }: Props) {
  const current = days.find((d) => d.date === day) ?? days[0];
  if (!current) {
    return <p className="card">No hourly data came back for this place. Try again in a minute.</p>;
  }
  const pack = getPack(countryCode);
  const { plan, hours } = current;
  const alert = renderAlert(plan, lang);
  const schoolHours = hours.filter((h) => h.hour * 60 < toMin(school.end) && (h.hour + 1) * 60 > toMin(school.start));

  return (
    <>
      <h1>{school.name}</h1>
      <p className="muted">
        {place ? `${place} · ` : ""}School day {school.start}–{school.end} ·{" "}
        {school.cooledClassrooms ? "air-conditioned classrooms" : "classrooms without cooling"} · rules: {pack.name}
      </p>

      <nav className="tabs" aria-label="Day">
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
        <h1 lang={lang}>{alert.headline}</h1>
        {lang !== "en" && <p className="muted">{plan.headline}</p>}
      </section>

      <nav className="tabs" aria-label="Alert language">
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
          <p className="muted" style={{ fontSize: ".8rem" }}>
            Non-English text is built from fixed templates so numbers and times cannot change. It is a machine draft and should be
            reviewed by a native speaker before wider use.
          </p>
        )}
      </section>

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

      {pack.referenceTriggers.length > 0 && (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Compared with the official rule</h2>
          {pack.referenceTriggers.map((t) => {
            const max = Math.max(...schoolHours.map((h) => h.tempC));
            const hit = plan.referenceTriggersHit.includes(t);
            return (
              <p key={t.label}>
                {t.label}: closes or acts at {t.tempC} °C air temperature. Today&apos;s school-hours maximum is{" "}
                <strong>{max.toFixed(1)} °C</strong> ({hit ? "trigger reached" : "trigger not reached"}).{" "}
                {!hit && plan.peakLevel >= 2 && (
                  <>Heat Bell still rates the day <strong>{LEVEL_NAMES[plan.peakLevel]}</strong> because humidity and sun raise the heat load that a single air-temperature number misses.</>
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
        <PrintButton label="Print this notice" />
      </section>
    </>
  );
}
