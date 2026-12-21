// Devpost thumbnail: 3:2 PNG (1500x1000). Usage: node scripts/thumbnail.mjs -> out/heat-bell-thumbnail.png
import { ensureBrowser } from "@remotion/renderer";
import puppeteer from "puppeteer-core";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
await ensureBrowser();
const find = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? find(join(d, e.name)) : /^chrome-headless-shell(.exe)?$/.test(e.name) ? [join(d, e.name)] : []));
const executablePath = find(here("../node_modules/.remotion/chrome-headless-shell/"))[0];
const img = "data:image/png;base64," + readFileSync(here("../public/shots/school-top.png")).toString("base64");
const html = `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:1500px;height:1000px;overflow:hidden;font-family:"Segoe UI",Arial,sans-serif;color:#fff4ea;
background:radial-gradient(900px 700px at 15% 0%,#5a2410 0%,#140e0b 70%)}
.glow{position:absolute;right:-200px;bottom:-250px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,#ff7a2f55,transparent 65%)}
.wrap{position:relative;padding:70px 80px}
.badge{display:inline-block;padding:10px 22px;border:2px solid #ff7a2f;border-radius:999px;color:#ffb066;font-size:26px;letter-spacing:.04em}
h1{font-size:150px;line-height:1;margin-top:34px;font-weight:800;letter-spacing:-.02em}
h1 span{color:#ff7a2f}
p{font-size:44px;line-height:1.25;margin-top:26px;max-width:1000px;color:#fff4ea}
.shot{position:absolute;left:80px;right:80px;bottom:-40px;height:430px;border-radius:22px 22px 0 0;overflow:hidden;border:3px solid #ff7a2f88;box-shadow:0 -10px 60px #ff7a2f44}
.shot img{width:100%;margin-top:-270px;display:block}
.pills{position:absolute;right:80px;top:80px;display:flex;flex-direction:column;gap:12px;align-items:flex-end;font-size:26px}
.pills b{padding:8px 18px;border-radius:12px;font-weight:600}
</style><div class="glow"></div><div class="wrap">
<div class="badge">Cosmo Hacks 2026 · Middle &amp; High School</div>
<h1>Heat <span>Bell</span></h1>
<p>Will it be too hot, or the air too dirty, for school today? What should the school change?</p>
<div class="pills"><b style="background:#4caf50;color:#0b1d0c">Low</b><b style="background:#f6b73c;color:#2a1c00">Moderate</b><b style="background:#ff8a3d;color:#2a1000">High</b><b style="background:#ef5350;color:#fff">Severe</b></div>
</div><div class="shot"><img src="${img}"></div>`;
const browser = await puppeteer.launch({ executablePath, headless: "shell" });
const page = await browser.newPage();
await page.setViewport({ width: 1500, height: 1000, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: "load" });
const out = here("../out/heat-bell-thumbnail.png");
await page.screenshot({ path: out });
await browser.close();
console.log("wrote", out, (statSync(out).size / 1024).toFixed(0) + " KB");
process.exit(0);
