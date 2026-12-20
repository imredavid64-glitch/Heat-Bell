// Takes screenshots of the live Heat Bell app for the video. Usage: node scripts/capture.mjs [baseUrl]
import { ensureBrowser } from "@remotion/renderer";
import puppeteer from "puppeteer-core";
import { readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { mkdirSync } from "node:fs";

const BASE = (process.argv[2] ?? "https://heat-bell.vercel.app").replace(/\/$/, "");
const OUT = fileURLToPath(new URL("../public/shots/", import.meta.url));
mkdirSync(OUT, { recursive: true });

await ensureBrowser();
// Remotion downloads a headless Chrome into node_modules/.remotion; reuse it for screenshots.
const root = fileURLToPath(new URL("../node_modules/.remotion/chrome-headless-shell/", import.meta.url));
const find = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? find(join(d, e.name)) : /^chrome-headless-shell(.exe)?$/.test(e.name) ? [join(d, e.name)] : []));
const executablePath = find(root)[0];
if (!executablePath || !existsSync(executablePath)) throw new Error("Chrome Headless Shell not found; run npx remotion browser ensure");
const browser = await puppeteer.launch({ executablePath, headless: "shell" });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1.5 });
await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function go(path, { wait = 1500, scroll = 0 } = {}) {
  await page.goto(BASE + path, { waitUntil: "networkidle2", timeout: 90000 });
  await sleep(wait);
  await page.evaluate((y) => window.scrollTo(0, y), scroll);
  await sleep(400);
}
const shot = async (name) => {
  await page.screenshot({ path: join(OUT, name) + ".png" });
  console.log("shot", name);
};

// Warm the school pages (first load can be slow).
for (const p of ["/s/dhaka-mirpur", "/s/nairobi-kibera", "/s/phoenix-central"]) await go(p, { wait: 500 });

await go("/");
await shot("home");

await go("/replay");
await shot("replay-top");
await go("/replay", { scroll: 640 });
await shot("replay-focus");

await go("/s/dhaka-mirpur?lang=en");
await shot("school-top");
await go("/s/dhaka-mirpur?lang=en", { scroll: 620 });
await shot("school-actions");
await go("/s/dhaka-mirpur?lang=bn", { scroll: 380 });
await shot("lang-bn");
await go("/s/delhi-rohini?lang=hi", { scroll: 380 });
await shot("lang-hi");

await go("/map", { wait: 4000 });
await shot("map");

// Save a few schools in the browser, then show My schools.
for (const id of ["dhaka-mirpur", "nairobi-kibera", "phoenix-central", "manila-quezon"]) {
  await go(`/s/${id}?lang=en`, { wait: 800 });
  const btns = await page.$$("button");
  for (const b of btns) {
    const t = await page.evaluate((el) => el.textContent ?? "", b);
    if (t.includes("Save school")) {
      await b.click();
      break;
    }
  }
  await sleep(500);
}
await go("/my", { wait: 9000 });
await shot("my");

// A few log entries, then the log page.
const today = new Date().toISOString().slice(0, 10);
await page.evaluate((day) => {
  const mk = (i, kind, school, level, note) => ({ id: "demo" + i, at: Date.now() - i, date: day, school, kind, level, note });
  localStorage.setItem(
    "hb:log",
    JSON.stringify([
      mk(1, "pe-moved", "Demo Primary School, Mirpur", 3, "PE moved to 08:00, recess indoors"),
      mk(2, "recess-indoor", "Demo Primary School, Mirpur", 2, "Kept the little ones inside after 10:00"),
      mk(3, "early-dismissal", "Demo Elementary School, Tondo", 3, "Dismissed at 11:30"),
    ]),
  );
}, today);
await go("/log", { wait: 1200 });
await shot("log");

await go("/about", { wait: 800 });
await shot("about");

await browser.close();
