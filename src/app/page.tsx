import Link from "next/link";
import { LocationButton } from "@/components/LocationButton";
import { RecentList } from "@/components/RecentList";
import { SEED_SCHOOLS } from "@/data/schools";

export default function Home() {
  return (
    <>
      <section className="hero">
        <h1>Will it be too hot for school today?</h1>
        <p className="lede">
          Pick any school. Heat Bell reads the hourly forecast and air quality, works out the heat stress children will actually feel, and tells the school what to
          change: move PE earlier, keep recess indoors, shorten the day, or close. In the language of the families, with the numbers shown.
        </p>
        <form className="search" action="/search" role="search">
          <input name="q" placeholder="Search a town or city, e.g. Dhaka, Nairobi, Manila" aria-label="Search a town or city" required minLength={2} />
          <button type="submit">Check this place</button>
        </form>
        <div className="row" style={{ marginTop: ".8rem" }}>
          <LocationButton />
          <Link className="btn ghost" href="/build">
            Build my school day
          </Link>
          <Link className="btn ghost" href="/replay">
            Replay Dhaka, April 2024
          </Link>
        </div>
        <div className="stats">
          <div>
            <b>242 M</b>
            <span>students disrupted by climate extremes in 2024 (UNICEF)</span>
          </div>
          <div>
            <b>~33 M</b>
            <span>Bangladeshi students out of school, April 2024</span>
          </div>
          <div>
            <b>6</b>
            <span>alert languages, free public data, no account</span>
          </div>
        </div>
      </section>

      <RecentList />

      <h2>Try a demo school</h2>
      <div className="grid">
        {SEED_SCHOOLS.map((s) => (
          <Link key={s.id} href={`/s/${s.id}`} className="card schoolcard" style={{ ["--lv" as string]: "var(--accent)" }}>
            <strong>{s.city}</strong>
            <span className="muted">{s.name}</span>
            <span className="muted small">
              {s.cooledClassrooms ? "Air-conditioned" : "No classroom cooling"} · {s.level}
            </span>
          </Link>
        ))}
      </div>

      <h2>What you get</h2>
      <div className="grid">
        <section className="card">
          <h3 style={{ marginTop: 0 }}>Actions, not just numbers</h3>
          <p className="muted">Each outdoor period gets a decision and the reason, quoting the forecast values behind it.</p>
        </section>
        <section className="card">
          <h3 style={{ marginTop: 0 }}>What-if timing</h3>
          <p className="muted">Slide PE or recess to another time and see the level change, or ask for the best slot of the day.</p>
        </section>
        <section className="card">
          <h3 style={{ marginTop: 0 }}>Saved in your browser</h3>
          <p className="muted">
            Save schools, tick the daily <Link href="/my">checklist</Link> and set alerts. Nothing is sent to an account.
          </p>
        </section>
        <section className="card">
          <h3 style={{ marginTop: 0 }}>Heat illness guide</h3>
          <p className="muted">
            A one-page <Link href="/guide">first-aid reference</Link> for staff, with public-health sources.
          </p>
        </section>
      </div>

      <h2>Why this exists</h2>
      <ul>
        <li>UNICEF counted at least 242 million students whose schooling was disrupted by climate extremes in 2024 (UNICEF, January 2025).</li>
        <li>
          In April 2024 Bangladesh closed schools nationwide for days, affecting about 33 million students, on a rule keyed to a single air temperature of 42 °C.
          Hot, humid, sunny days below that number are still dangerous for children outdoors.
        </li>
        <li>
          Wealthier school systems already manage sport by wet-bulb globe temperature (WBGT). Most schools in the world have no such tool. Heat Bell brings it to
          any school with a phone and free public data.
        </li>
      </ul>
    </>
  );
}
