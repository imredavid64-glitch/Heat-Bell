import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <div className="empty">
      <h1>No connection</h1>
      <p>This page has not been opened on this device before, so there is no saved copy to show.</p>
      <p>
        Your saved schools keep their last forecast. <Link href="/my">Open My schools</Link>, and reconnect to refresh.
      </p>
    </div>
  );
}
