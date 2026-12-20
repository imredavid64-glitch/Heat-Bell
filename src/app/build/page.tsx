import type { Metadata } from "next";
import { BuildForm } from "@/components/BuildForm";
import type { SP } from "@/lib/query";
import { parseSpec } from "@/lib/schoolSpec";

export const metadata: Metadata = { title: "Build a school day" };

export default async function BuildPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const initial = parseSpec(sp);
  return (
    <>
      <div className="sectionhead">
        <h1>Build a school day</h1>
        <p className="muted">
          Enter the school&apos;s location, hours and outdoor periods. Heat Bell then checks each period against the forecast. The result has a shareable link, so
          nobody needs an account.
        </p>
      </div>
      <BuildForm initial={initial} />
    </>
  );
}
