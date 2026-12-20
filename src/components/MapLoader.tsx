"use client";

import dynamic from "next/dynamic";
import type { Pin } from "./Map";

const Map = dynamic(() => import("./Map"), {
  ssr: false,
  loading: () => <div className="map card">Loading map…</div>,
});

export default function MapLoader({ pins }: { pins: Pin[] }) {
  return <Map pins={pins} />;
}
