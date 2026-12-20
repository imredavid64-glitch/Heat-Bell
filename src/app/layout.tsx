import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { OfflineBanner, ServiceWorkerRegistration } from "@/components/PwaSupport";
import { ThemeToggle } from "@/components/ThemeToggle";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Heat Bell", template: "%s | Heat Bell" },
  description:
    "Pick any school in the world. Heat Bell reads the hourly forecast and air quality and tells the school what to change today: move PE earlier, keep recess indoors, shorten the day, or close.",
  applicationName: "Heat Bell",
  icons: { apple: "/pwa-icon/180" },
  appleWebApp: { capable: true, title: "Heat Bell", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff8f1" },
    { media: "(prefers-color-scheme: dark)", color: "#15100d" },
  ],
};

// Runs before first paint so a saved light/dark choice never flashes the wrong theme.
const THEME_SCRIPT = `try{var t=localStorage.getItem("hb:theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="site">
          <div className="wrap">
            <Link className="brand" href="/">
              <Logo /> Heat Bell
            </Link>
            <nav aria-label="Main">
              <Link href="/">Schools</Link>
              <Link href="/my">My schools</Link>
              <Link href="/build">Build</Link>
              <Link href="/log">Log</Link>
              <Link href="/map">District map</Link>
              <Link href="/replay">Replay</Link>
              <Link href="/guide">Guide</Link>
              <Link href="/about">How it works</Link>
            </nav>
            <ThemeToggle />
          </div>
        </header>
        <OfflineBanner />
        <main id="main" className="wrap">
          {children}
        </main>
        <footer className="site">
          <div className="wrap">
            <p>
              Heat Bell gives <strong>estimates</strong> to support a decision by a teacher or head. It is not medical advice and it
              does not replace local authority rules. WBGT is modelled from forecast data (Liljegren 2008); see{" "}
              <Link href="/about">How it works</Link>. Saved schools, recent views and checklists stay in this browser only.
            </p>
            <p>
              Weather and air quality data by <a href="https://open-meteo.com/">Open-Meteo.com</a> (
              <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>). Map tiles ©{" "}
              <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors.
            </p>
          </div>
        </footer>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
