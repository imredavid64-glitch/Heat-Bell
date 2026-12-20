import { notFound } from "next/navigation";
import { findSeed } from "@/data/schools";
import { SchoolView } from "@/components/SchoolView";
import { fetchForecast } from "@/lib/data/openmeteo";
import { langParam, link, one, type SP } from "@/lib/query";
import { specFromSeed } from "@/lib/schoolSpec";
import { plansFromPoints } from "@/lib/service";

export default async function SchoolPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SP>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const seed = findSeed(id);
  if (!seed) notFound();
  const spec = specFromSeed(seed);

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
  const lang = langParam(sp.lang, seed.lang);
  const day = one(sp.day) ?? days[0]?.date ?? "";
  return (
    <SchoolView
      spec={spec}
      days={days}
      day={day}
      lang={lang}
      href={(c) => link(`/s/${id}`, { day: c.day ?? day, lang: c.lang ?? lang })}
    />
  );
}
