import Link from "next/link";
import { searchPlaces, type Place } from "@/lib/data/openmeteo";
import { link, one, type SP } from "@/lib/query";

export const metadata = { title: "Search" };

export default async function Search({ searchParams }: { searchParams: Promise<SP> }) {
  const q = (one((await searchParams).q) ?? "").trim();
  let places: Place[] = [];
  let failed = false;
  if (q.length >= 2) {
    try {
      places = await searchPlaces(q);
    } catch {
      failed = true;
    }
  }
  return (
    <>
      <h1>Results for “{q}”</h1>
      <form className="search" action="/search" role="search">
        <input name="q" defaultValue={q} aria-label="Search a town or city" required minLength={2} />
        <button type="submit">Search</button>
      </form>
      {failed && <p className="card">The place search is not answering right now. Try again in a minute.</p>}
      {!failed && places.length === 0 && q.length >= 2 && <p className="card">No place found. Try the nearest larger town.</p>}
      <div className="grid">
        {places.map((p, i) => (
          <Link
            key={i}
            className="card"
            style={{ textDecoration: "none", color: "inherit" }}
            href={link("/check", {
              lat: p.latitude.toFixed(4),
              lon: p.longitude.toFixed(4),
              name: `School in ${p.name}`,
              place: [p.name, p.admin1, p.country].filter(Boolean).join(", "),
              cc: p.countryCode,
            })}
          >
            <strong>{p.name}</strong>
            <br />
            <span className="muted">{[p.admin1, p.country].filter(Boolean).join(", ")}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
