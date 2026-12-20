import Link from "next/link";
import { SchoolView } from "@/components/SchoolView";
import { fetchForecast } from "@/lib/data/openmeteo";
import { defaultLang } from "@/lib/profile";
import { langParam, one, type SP } from "@/lib/query";
import { parseSpec, specParams } from "@/lib/schoolSpec";
import { plansFromPoints } from "@/lib/service";

export const metadata = { title: "Check a school" };

export default async function Check({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const spec = parseSpec(sp);
  if (!spec) {
    return (
      <section className="card">
        <h1>Missing or invalid location</h1>
        <p>
          Start from the <Link href="/">search box</Link> or <Link href="/build">build a school day</Link> yourself.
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
  const lang = langParam(sp.lang, defaultLang(spec.cc));
  const day = one(sp.day) ?? days[0]?.date ?? "";
  const href = (c: { day?: string; lang?: string }) => {
    const q = specParams(spec);
    q.set("day", c.day ?? day);
    q.set("lang", c.lang ?? lang);
    return `/check?${q.toString()}`;
  };
  const flip = (changes: { cooled?: boolean; level?: "primary" | "secondary" }) => {
    const q = specParams(spec);
    if (changes.cooled !== undefined) {
      if (changes.cooled) q.set("cooled", "1");
      else q.delete("cooled");
    }
    if (changes.level) q.set("level", changes.level);
    q.set("lang", lang);
    return `/check?${q.toString()}`;
  };
  return (
    <>
      <SchoolView spec={spec} days={days} day={day} lang={lang} href={href} />
      <p className="card noprint small">
        School day {spec.profile.start}–{spec.profile.end} with {spec.profile.outdoorPeriods.length || "no"} outdoor period
        {spec.profile.outdoorPeriods.length === 1 ? "" : "s"}.{" "}
        <Link href={`/build?${specParams(spec).toString()}`}>Edit the timetable</Link>
        {" · "}
        <Link href={flip({ cooled: !spec.profile.cooledClassrooms })}>
          {spec.profile.cooledClassrooms ? "Classrooms have no cooling" : "Classrooms are air-conditioned"}
        </Link>
        {" · "}
        <Link href={flip({ level: spec.profile.level === "primary" ? "secondary" : "primary" })}>
          {spec.profile.level === "primary" ? "This is a secondary school" : "This is a primary school"}
        </Link>
      </p>
    </>
  );
}
