import { notFound } from "next/navigation";
import { findSeed } from "@/data/schools";
import { SchoolView } from "@/components/SchoolView";
import { fetchForecast } from "@/lib/data/openmeteo";
import { langParam, link, one, type SP } from "@/lib/query";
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
  const school = findSeed(id);
  if (!school) notFound();

  let days;
  try {
    days = plansFromPoints(school, await fetchForecast(school.lat, school.lon, 5), school.countryCode);
  } catch {
    return <p className="card">The forecast service is not answering right now. Try again in a minute.</p>;
  }
  const lang = langParam(sp.lang, school.lang);
  const day = one(sp.day) ?? days[0]?.date ?? "";
  return (
    <SchoolView
      school={school}
      countryCode={school.countryCode}
      place={school.city}
      days={days}
      day={day}
      lang={lang}
      href={(c) => link(`/s/${id}`, { day: c.day ?? day, lang: c.lang ?? lang })}
    />
  );
}
