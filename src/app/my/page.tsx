import type { Metadata } from "next";
import Link from "next/link";
import { InstallButton } from "@/components/PwaSupport";
import { SavedDashboard } from "@/components/SavedDashboard";

export const metadata: Metadata = { title: "My schools" };

export default function MyPage() {
  return (
    <>
      <div className="sectionhead">
        <h1>My schools</h1>
        <p className="muted">
          Schools you saved, worst heat risk first. The list is kept in this browser only. <Link href="/build">Build another school day</Link> or{" "}
          <Link href="/">pick from the examples</Link>.
        </p>
      </div>
      <SavedDashboard />
      <section className="card" aria-labelledby="install">
        <h2 id="install" style={{ marginTop: 0 }}>
          Use it as an app
        </h2>
        <InstallButton />
      </section>
    </>
  );
}
