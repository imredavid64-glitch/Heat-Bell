"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Use the device location to open a school page. The location goes into the URL only; it is never stored or sent elsewhere. */
export function LocationButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  return (
    <>
      <button
        type="button"
        className="btn ghost"
        disabled={busy}
        onClick={() => {
          if (!("geolocation" in navigator)) {
            setMsg("This browser cannot share a location. Search for a place instead.");
            return;
          }
          setBusy(true);
          setMsg("");
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              const q = new URLSearchParams({
                lat: pos.coords.latitude.toFixed(3),
                lon: pos.coords.longitude.toFixed(3),
                name: "My school",
                place: "Near your location",
              });
              router.push(`/check?${q.toString()}`);
            },
            () => {
              setBusy(false);
              setMsg("Location was not shared. Search for a place instead.");
            },
            { timeout: 10000, maximumAge: 600000 },
          );
        }}
      >
        <span aria-hidden="true">◎</span> {busy ? "Finding you…" : "Use my location"}
      </button>
      <span role="status" className="small" style={{ flexBasis: "100%" }}>
        {msg}
      </span>
    </>
  );
}
