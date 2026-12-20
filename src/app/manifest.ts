import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Heat Bell",
    short_name: "Heat Bell",
    description: "School-day heat and air-quality decisions for any school.",
    start_url: "/my",
    display: "standalone",
    background_color: "#fff8f1",
    theme_color: "#c2410c",
    icons: [{ src: "/icon", sizes: "64x64", type: "image/png" }],
  };
}
