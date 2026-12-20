import { SchoolView } from "@/components/SchoolView";
import { fetchForecast } from "@/lib/data/openmeteo";
import { defaultLang, typicalSchool } from "@/lib/profile";
import { langParam, link, one, type SP } from "@/lib/query";
import { plansFromPoints } from "@/lib/service";

export const metadata = { title: "Check a school" };

export default async function Check({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lat = Number(one(sp.lat));
  const lon = Number(one(sp.lon));
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return <p className="card">Missing or invalid location. Start from the search box on the home page.</p>;
  }
  const name = (one(sp.name) ?? "School").slice(0, 80);
  const cc = one(sp.cc)?.toUpperCase();
  const level = one(sp.level) === "secondary" ? "secondary" : "primary";
  const cooled = one(sp.cooled) === "1";
  const school = typicalSchool(name, level, cooled);

  let days;
  try {
    days = plansFromPoints(school, await fetchForecast(lat, lon, 5), cc);
  } catch {
    return <p className="card">The forecast service is not answering right now. Try again in a minute.</p>;
  }
  const lang = langParam(sp.lang, defaultLang(cc));
  const day = one(sp.day) ?? days[0]?.date ?? "";
  const base = { lat: String(lat), lon: String(lon), name, place: one(sp.place), cc, level, cooled: cooled ? "1" : undefined };
  return (
    <>
      <SchoolView
        school={school}
        countryCode={cc}
        place={one(sp.place)}
        days={days}
        day={day}
        lang={lang}
        href={(c) => link("/check", { ...base, day: c.day ?? day, lang: c.lang ?? lang })}
      />
      <p className="card noprint">
        Assumed school day: {school.start}–{school.end}, PE 10:00–11:00, recess 12:00–12:30.{" "}
        <a href={link("/check", { ...base, day, lang, cooled: cooled ? undefined : "1" })}>
          {cooled ? "Classrooms have no cooling" : "Classrooms are air-conditioned"}
        </a>
        {" · "}
        <a href={link("/check", { ...base, day, lang, level: level === "primary" ? "secondary" : undefined })}>
          {level === "primary" ? "This is a secondary school" : "This is a primary school"}
        </a>
      </p>
    </>
  );
}
