import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Heat Bell", template: "%s | Heat Bell" },
  description:
    "Pick any school in the world. Heat Bell reads the hourly forecast and air quality and tells the school what to change today: move PE earlier, keep recess indoors, shorten the day, or close.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site">
          <div className="wrap">
            <Link className="brand" href="/">
              Heat Bell
            </Link>
            <nav aria-label="Main">
              <Link href="/">Schools</Link>
              <Link href="/map">District map</Link>
              <Link href="/replay">Replay: Bangladesh 2024</Link>
              <Link href="/about">How it works</Link>
            </nav>
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer className="site">
          <div className="wrap">
            <p>
              Heat Bell gives <strong>estimates</strong> to support a decision by a teacher or head. It is not medical advice and it
              does not replace local authority rules. Estimated WBGT uses a documented simplified model; see{" "}
              <Link href="/about">How it works</Link>.
            </p>
            <p>
              Weather and air quality data by{" "}
              <a href="https://open-meteo.com/">Open-Meteo.com</a> (
              <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). Map tiles ©{" "}
              <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
