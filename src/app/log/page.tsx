import type { Metadata } from "next";
import { HeatLog } from "@/components/HeatLog";
import { one, type SP } from "@/lib/query";

export const metadata: Metadata = { title: "Heat log" };

export default async function LogPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const level = Number(one(sp.level));
  return (
    <>
      <div className="sectionhead">
        <h1>Heat log</h1>
        <p className="muted">
          A simple record of what your school did on hot or smoky days and what Heat Bell showed at the time. Useful for a district report or for learning what worked.
        </p>
      </div>
      <HeatLog school={one(sp.school)?.slice(0, 80)} date={one(sp.date)} level={one(sp.level) !== undefined && Number.isInteger(level) ? level : undefined} />
    </>
  );
}
