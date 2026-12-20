"use client";

import { useState } from "react";
import { LevelPill } from "@/components/LevelPill";
import { assessSlot, bestSlot, type SlotHour } from "@/lib/whatif";
import { LEVEL_NAMES } from "@/lib/heat/types";

interface Props {
  hours: SlotHour[];
  start: string;
  end: string;
  defaultStart?: string;
}

/** "Can we go outside at 11:00 for 45 minutes?" Answered from the same hourly numbers as the plan. */
export function WhatIf({ hours, start, end, defaultStart }: Props) {
  const [at, setAt] = useState(defaultStart ?? start);
  const [mins, setMins] = useState(45);
  const r = assessSlot(hours, at, mins);
  const best = bestSlot(hours, start, end, mins);
  const better = best && !r.noData && (best.level < r.level || (best.level === r.level && best.wbgtSunC < r.wbgtSunC - 0.5)) ? best : null;
  const sameBest = best && best.start === at;

  return (
    <section className="card noprint" aria-labelledby="whatif">
      <h2 id="whatif">Try a time</h2>
      <p className="muted small">Pick a start time and how long the class is outside. This uses the same hourly numbers as the plan above.</p>
      <div className="slider">
        <div className="field">
          <label htmlFor="wi-start">Start</label>
          <input id="wi-start" type="time" value={at} min={start} max={end} step={900} onChange={(e) => e.target.value && setAt(e.target.value)} />
        </div>
        <div className="field" style={{ flex: "1 1 12rem" }}>
          <label htmlFor="wi-mins">Outside for {mins} min</label>
          <input id="wi-mins" type="range" min={15} max={120} step={15} value={mins} onChange={(e) => setMins(Number(e.target.value))} />
        </div>
      </div>
      {r.noData ? (
        <div className="result">No hourly data for that time, so Heat Bell cannot say anything about it.</div>
      ) : (
        <div className={`result l-${r.level}`} aria-live="polite">
          <p style={{ margin: 0 }}>
            <LevelPill level={r.level} /> <strong>{r.start}–{r.end}</strong>: outdoor heat load up to <strong>{r.wbgtSunC.toFixed(1)} °C</strong> WBGT
            {r.aqi != null && (
              <>
                , air quality up to AQI <strong>{r.aqi}</strong>
              </>
            )}
            .
          </p>
          <p style={{ margin: ".3rem 0 0" }} className="small">
            {r.level >= 3
              ? `${LEVEL_NAMES[r.level]} risk: keep this indoors if you can.`
              : r.level === 2
                ? "High risk: shorten it, keep it light, and have water and shade ready."
                : r.level === 1
                  ? "Moderate: fine with water breaks and shade."
                  : "Low: normal outdoor time."}
            {better && (
              <>
                {" "}
                A better time for the same length:{" "}
                <button type="button" className="btn ghost small" onClick={() => setAt(better.start)}>
                  {better.start}–{better.end}
                </button>{" "}
                ({LEVEL_NAMES[better.level]}, {better.wbgtSunC.toFixed(1)} °C).
              </>
            )}
            {!better && sameBest && <> This is already the coolest start for this length today.</>}
          </p>
        </div>
      )}
    </section>
  );
}
