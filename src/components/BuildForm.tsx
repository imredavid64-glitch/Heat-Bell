"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/Toast";
import { toMin } from "@/lib/heat/recommend";
import { MAX_PERIODS, cleanSpec, pageHref, type SchoolSpec } from "@/lib/schoolSpec";
import { useSaved } from "@/lib/store";

interface Place {
  name: string;
  admin1?: string;
  country?: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
}
interface Period {
  name: string;
  start: string;
  end: string;
  vigorous: boolean;
}

/** Build a school with its own timetable. Validated with the same cleaner that guards URLs and storage. */
export function BuildForm({ initial }: { initial: SchoolSpec | null }) {
  const router = useRouter();
  const { save } = useSaved();
  const [toast, show] = useToast();
  const [name, setName] = useState(initial?.name ?? "");
  const [place, setPlace] = useState(initial?.place ?? "");
  const [lat, setLat] = useState(initial ? String(initial.lat) : "");
  const [lon, setLon] = useState(initial ? String(initial.lon) : "");
  const [cc, setCc] = useState(initial?.cc ?? "");
  const [level, setLevel] = useState<"primary" | "secondary">(initial?.profile.level ?? "primary");
  const [cooled, setCooled] = useState(initial?.profile.cooledClassrooms ?? false);
  const [start, setStart] = useState(initial?.profile.start ?? "08:00");
  const [end, setEnd] = useState(initial?.profile.end ?? "14:00");
  const [periods, setPeriods] = useState<Period[]>(
    initial?.profile.outdoorPeriods ?? [
      { name: "PE", start: "10:00", end: "11:00", vigorous: true },
      { name: "Recess", start: "12:00", end: "12:30", vigorous: false },
    ],
  );
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  async function search() {
    if (q.trim().length < 2) return;
    setSearching(true);
    setError("");
    try {
      const r = await fetch(`/api/geocode?q=${encodeURIComponent(q.trim())}`);
      const j = (await r.json()) as { places?: Place[] };
      setResults(r.ok ? (j.places ?? []) : []);
      if (!r.ok) setError("Place search is not answering. Type the latitude and longitude instead.");
    } catch {
      setError("Place search is not answering. Type the latitude and longitude instead.");
    }
    setSearching(false);
  }

  function pick(p: Place) {
    setLat(p.latitude.toFixed(4));
    setLon(p.longitude.toFixed(4));
    setCc(p.countryCode ?? "");
    setPlace([p.name, p.admin1, p.country].filter(Boolean).join(", "));
    if (!name.trim()) setName(`School in ${p.name}`);
    setResults(null);
  }

  function build(): SchoolSpec | null {
    setError("");
    if (!(toMin(end) > toMin(start))) {
      setError("The school day must end after it starts.");
      return null;
    }
    const spec = cleanSpec({
      name: name.trim() || "School",
      place: place || undefined,
      lat: Number(lat),
      lon: Number(lon),
      cc: cc || undefined,
      profile: { name: name.trim() || "School", level, start, end, cooledClassrooms: cooled, outdoorPeriods: periods },
    });
    if (!spec) setError("Pick a place or enter a valid latitude (−90 to 90) and longitude (−180 to 180), and check every time.");
    return spec;
  }

  const patch = (i: number, p: Partial<Period>) => setPeriods((ps) => ps.map((x, j) => (j === i ? { ...x, ...p } : x)));

  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault();
        const spec = build();
        if (spec) router.push(pageHref(spec));
      }}
    >
      <h2 style={{ marginTop: 0 }}>1. Where is it?</h2>
      <div className="row">
        <div className="field" style={{ flex: "1 1 14rem" }}>
          <label htmlFor="b-q">Search a town or city</label>
          <input
            id="b-q"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                search();
              }
            }}
            placeholder="Khulna"
          />
        </div>
        <button type="button" className="btn ghost" onClick={search} disabled={searching}>
          {searching ? "Searching…" : "Find"}
        </button>
      </div>
      {results && (
        <ul className="checks" aria-label="Places found">
          {results.length === 0 && <li className="muted">No matches. Try another spelling or enter the coordinates.</li>}
          {results.map((p) => (
            <li key={`${p.latitude},${p.longitude}`}>
              <button type="button" className="chip" onClick={() => pick(p)}>
                {[p.name, p.admin1, p.country].filter(Boolean).join(", ")}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="row">
        <div className="field">
          <label htmlFor="b-lat">Latitude</label>
          <input id="b-lat" inputMode="decimal" value={lat} onChange={(e) => setLat(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="b-lon">Longitude</label>
          <input id="b-lon" inputMode="decimal" value={lon} onChange={(e) => setLon(e.target.value)} required />
        </div>
        <div className="field">
          <label htmlFor="b-cc">Country code</label>
          <input id="b-cc" maxLength={2} value={cc} onChange={(e) => setCc(e.target.value.toUpperCase())} placeholder="BD" style={{ width: "5rem" }} />
        </div>
      </div>
      <p className="muted small">The country code picks the local rule pack (for example the Bangladesh 42 °C reference) and the first alert language. Optional.</p>

      <h2>2. The school</h2>
      <div className="row">
        <div className="field" style={{ flex: "1 1 14rem" }}>
          <label htmlFor="b-name">School name</label>
          <input id="b-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Riverside Primary" />
        </div>
        <div className="field">
          <label htmlFor="b-level">Level</label>
          <select id="b-level" value={level} onChange={(e) => setLevel(e.target.value === "secondary" ? "secondary" : "primary")}>
            <option value="primary">Primary</option>
            <option value="secondary">Secondary</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="b-start">Starts</label>
          <input id="b-start" type="time" value={start} onChange={(e) => e.target.value && setStart(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="b-end">Ends</label>
          <input id="b-end" type="time" value={end} onChange={(e) => e.target.value && setEnd(e.target.value)} />
        </div>
      </div>
      <label className="row" style={{ gap: ".5rem", marginTop: ".6rem" }}>
        <input type="checkbox" checked={cooled} onChange={(e) => setCooled(e.target.checked)} /> Classrooms are air-conditioned
      </label>

      <h2>3. Outdoor periods</h2>
      <p className="muted small">PE, recess, assembly, sports. Mark the strenuous ones; they are held to a stricter limit.</p>
      {periods.map((p, i) => (
        <div className="row" key={i} style={{ alignItems: "flex-end", marginBottom: ".4rem" }}>
          <div className="field" style={{ flex: "1 1 9rem" }}>
            <label htmlFor={`p-n-${i}`}>Name</label>
            <input id={`p-n-${i}`} value={p.name} maxLength={24} onChange={(e) => patch(i, { name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor={`p-s-${i}`}>From</label>
            <input id={`p-s-${i}`} type="time" value={p.start} onChange={(e) => e.target.value && patch(i, { start: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor={`p-e-${i}`}>To</label>
            <input id={`p-e-${i}`} type="time" value={p.end} onChange={(e) => e.target.value && patch(i, { end: e.target.value })} />
          </div>
          <label className="row" style={{ gap: ".4rem" }}>
            <input type="checkbox" checked={p.vigorous} onChange={(e) => patch(i, { vigorous: e.target.checked })} /> Strenuous
          </label>
          <button type="button" className="btn ghost small" onClick={() => setPeriods((ps) => ps.filter((_, j) => j !== i))}>
            Remove
          </button>
        </div>
      ))}
      {periods.length < MAX_PERIODS && (
        <button type="button" className="btn ghost small" onClick={() => setPeriods((ps) => [...ps, { name: "Outdoor", start: "10:00", end: "10:30", vigorous: false }])}>
          Add a period
        </button>
      )}

      {error && (
        <p role="alert" className="warn" style={{ marginTop: "1rem" }}>
          {error}
        </p>
      )}
      <div className="row" style={{ marginTop: "1rem" }}>
        <button type="submit" className="btn">
          Check this school
        </button>
        <button
          type="button"
          className="btn ghost"
          onClick={() => {
            const spec = build();
            if (!spec) return;
            show(save(spec) ? "Saved to My schools (this browser only)" : "Could not save: browser storage is blocked");
          }}
        >
          Save without opening
        </button>
      </div>
      {toast}
    </form>
  );
}
