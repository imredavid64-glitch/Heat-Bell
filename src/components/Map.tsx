"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";

export interface Pin {
  id: string;
  name: string;
  city: string;
  lat: number;
  lon: number;
  level: number | null;
  levelName: string;
  headline: string;
}

const FALLBACK = ["#2e7d32", "#f9a825", "#ef6c00", "#c62828", "#6a1b9a"];

export default function Map({ pins }: { pins: Pin[] }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current) return;
    const map = L.map(el.current, { worldCopyJump: true }).setView([15, 60], 2);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);

    const css = getComputedStyle(document.documentElement);
    const colorFor = (n: number) => css.getPropertyValue(`--l${n}`).trim() || FALLBACK[n];
    const bounds: L.LatLngTuple[] = [];
    for (const p of pins) {
      const color = p.level == null ? "#888" : colorFor(p.level);
      const m = L.circleMarker([p.lat, p.lon], { radius: 11, color: "#fff", weight: 2, fillColor: color, fillOpacity: 0.95 }).addTo(map);
      const box = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = p.city;
      const sub = document.createElement("div");
      sub.textContent = p.name;
      const status = document.createElement("div");
      status.textContent = p.level == null ? "No forecast right now" : `${p.levelName}: ${p.headline}`;
      const a = document.createElement("a");
      a.href = `/s/${p.id}`;
      a.textContent = "Open this school";
      box.append(title, sub, status, a);
      m.bindPopup(box);
      bounds.push([p.lat, p.lon]);
    }
    if (bounds.length) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 5 });
    return () => {
      map.remove();
    };
  }, [pins]);

  return <div ref={el} className="map" role="region" aria-label="Map of demo schools coloured by today's risk level" />;
}
