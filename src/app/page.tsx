import Link from "next/link";
import { SEED_SCHOOLS } from "@/data/schools";

export default function Home() {
  return (
    <>
      <h1>Will it be too hot for school today?</h1>
      <p style={{ fontSize: "1.1rem" }}>
        Pick any school. Heat Bell reads the hourly forecast and air quality, works out the heat stress children will actually
        feel, and tells the school what to change: move PE earlier, keep recess indoors, shorten the day, or close. In the
        language of the families, with the numbers shown.
      </p>

      <form className="search" action="/search" role="search">
        <input name="q" placeholder="Search a town or city, e.g. Dhaka, Nairobi, Manila" aria-label="Search a town or city" required minLength={2} />
        <button type="submit">Check this place</button>
      </form>

      <h2>Try a demo school</h2>
      <div className="grid">
        {SEED_SCHOOLS.map((s) => (
          <Link key={s.id} href={`/s/${s.id}`} className="card" style={{ textDecoration: "none", color: "inherit" }}>
            <strong>{s.city}</strong>
            <br />
            <span className="muted">{s.name}</span>
            <br />
            <span className="muted" style={{ fontSize: ".85rem" }}>
              {s.cooledClassrooms ? "Air-conditioned" : "No classroom cooling"} · {s.level}
            </span>
          </Link>
        ))}
      </div>
      <p>
        <Link href="/replay">See what Heat Bell would have said during the Bangladesh heatwave of April 2024 →</Link>
      </p>

      <h2>Why this exists</h2>
      <ul>
        <li>UNICEF counted at least 242 million students whose schooling was disrupted by climate extremes in 2024 (UNICEF, January 2025).</li>
        <li>
          In April 2024 Bangladesh closed schools nationwide for days, affecting about 33 million students, on a rule keyed to a single air
          temperature of 42 °C. Hot, humid, sunny days below that number are still dangerous for children outdoors.
        </li>
        <li>
          Wealthier school systems already manage sport by wet-bulb globe temperature (WBGT). Most schools in the world have no such tool. Heat
          Bell brings it to any school with a phone and free public data.
        </li>
      </ul>
    </>
  );
}
