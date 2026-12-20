import { toMin } from "@/lib/heat/recommend";
import { LEVEL_NAMES, type HourAssessment, type SchoolProfile } from "@/lib/heat/types";

const W = 720;
const H = 190;
const LEFT = 8;
const TOP = 14;
const BAR_AREA = 110;
const COL = (W - LEFT * 2) / 24;
const VMIN = 15;
const VMAX = 42;

const x = (min: number) => LEFT + (min / 60) * COL;

/** Hour-by-hour outdoor WBGT, coloured by risk level, with school hours and outdoor periods. */
export function Timeline({ hours, school }: { hours: HourAssessment[]; school: SchoolProfile }) {
  const s = toMin(school.start);
  const e = toMin(school.end);
  const byHour = new Map(hours.map((h) => [h.hour, h]));
  const desc = hours
    .filter((h) => h.hour * 60 >= s - 59 && h.hour * 60 < e)
    .map((h) => `${String(h.hour).padStart(2, "0")}:00 ${LEVEL_NAMES[h.level]}`)
    .join(", ");

  return (
    <div className="tl">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Hourly heat and air quality risk. ${desc}`}>
        <rect x={x(s)} y={TOP - 8} width={x(e) - x(s)} height={BAR_AREA + 14} rx={4} style={{ fill: "var(--line)", opacity: 0.45 }} />
        {Array.from({ length: 24 }, (_, h) => {
          const a = byHour.get(h);
          if (!a) return null;
          const v = Math.min(VMAX, Math.max(VMIN, a.wbgtSunC));
          const bh = ((v - VMIN) / (VMAX - VMIN)) * BAR_AREA;
          return (
            <g key={h}>
              <rect x={x(h * 60) + 2} y={TOP + BAR_AREA - bh} width={COL - 4} height={bh} rx={2} style={{ fill: `var(--l${a.level})` }}>
                <title>{`${String(h).padStart(2, "0")}:00  ${LEVEL_NAMES[a.level]}  WBGT ${a.wbgtSunC.toFixed(1)} °C  ${a.tempC.toFixed(0)} °C`}</title>
              </rect>
              {a.level > 0 && (
                <text x={x(h * 60) + COL / 2} y={TOP + BAR_AREA - bh - 3} textAnchor="middle" style={{ fontWeight: 700 }}>
                  {a.level}
                </text>
              )}
            </g>
          );
        })}
        {[0, 3, 6, 9, 12, 15, 18, 21].map((h) => (
          <text key={h} x={x(h * 60)} y={TOP + BAR_AREA + 14}>
            {String(h).padStart(2, "0")}:00
          </text>
        ))}
        <line x1={x(s)} x2={x(s)} y1={TOP + BAR_AREA + 20} y2={H - 4} style={{ stroke: "var(--muted)" }} />
        <line x1={x(e)} x2={x(e)} y1={TOP + BAR_AREA + 20} y2={H - 4} style={{ stroke: "var(--muted)" }} />
        <text x={x(s) + 4} y={TOP + BAR_AREA + 32}>
          school {school.start}–{school.end}
        </text>
        {school.outdoorPeriods.map((p, i) => (
          <g key={p.name}>
            <rect x={x(toMin(p.start))} y={TOP + BAR_AREA + 38 + i * 0} width={x(toMin(p.end)) - x(toMin(p.start))} height={10} rx={2} style={{ fill: "var(--accent)", opacity: 0.85 }} />
            <text x={x(toMin(p.start))} y={TOP + BAR_AREA + 62 + (i % 2) * 12}>
              {p.name} {p.start}
            </text>
          </g>
        ))}
      </svg>
      <p className="muted" style={{ fontSize: ".8rem", margin: ".25rem 0 0" }}>
        Bar height is estimated outdoor WBGT in the sun (15–42 °C). Number above a bar is the risk level (1 moderate, 2 high, 3 severe, 4 extreme).
      </p>
    </div>
  );
}
