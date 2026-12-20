import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/my",
    name: "Heat Bell",
    short_name: "Heat Bell",
    description: "School-day heat and air-quality decisions for any school. Works offline with your last saved plans.",
    start_url: "/my",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fff8f1",
    theme_color: "#c2410c",
    categories: ["education", "weather", "health"],
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/maskable", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "My schools", short_name: "My schools", url: "/my" },
      { name: "Build a school day", short_name: "Build", url: "/build" },
      { name: "Heat log", short_name: "Log", url: "/log" },
    ],
  };
}
