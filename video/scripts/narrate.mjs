// Neural narration: Microsoft Edge Read Aloud voices via msedge-tts, with word timings.
// Writes public/audio/<id>.mp3 and src/timing.json = { id: { seconds, words: [{w, s, e}] } }.
import { MsEdgeTTS, OUTPUT_FORMAT } from "msedge-tts";
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync, statSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const script = JSON.parse(readFileSync(join(root, "src", "script.json"), "utf8"));
const VOICES = [process.env.HB_VOICE, "en-US-AndrewNeural", "en-US-AvaNeural", "en-US-AriaNeural"].filter(Boolean);
const RATE = process.env.HB_RATE || "-3%";
const KBPS = 48;

async function synth(voice, text, dir) {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const tts = new MsEdgeTTS();
  await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3, { wordBoundaryEnabled: true });
  await tts.toFile(dir, text, { rate: RATE });
  const meta = JSON.parse(readFileSync(join(dir, "metadata.json"), "utf8")).Metadata ?? [];
  const bounds = meta
    .filter((m) => m.Type === "WordBoundary")
    .map((m) => ({ t: m.Data.text.Text, s: m.Data.Offset / 1e7, e: (m.Data.Offset + m.Data.Duration) / 1e7 }));
  const bytes = statSync(join(dir, "audio.mp3")).size;
  return { bounds, seconds: (bytes * 8) / (KBPS * 1000) };
}

// Map the displayed words (split on spaces) onto the synthesizer's word boundaries.
function align(display, bounds) {
  if (display.length === bounds.length) return display.map((w, i) => ({ w, s: bounds[i].s, e: bounds[i].e }));
  const total = display.reduce((a, w) => a + w.length, 0);
  const t0 = bounds[0]?.s ?? 0;
  const t1 = bounds[bounds.length - 1]?.e ?? 1;
  let acc = 0;
  return display.map((w) => {
    const s = t0 + ((t1 - t0) * acc) / total;
    acc += w.length;
    return { w, s, e: t0 + ((t1 - t0) * acc) / total };
  });
}

const tmp = join(root, "out", "tts-tmp");
const outDir = join(root, "public", "audio");
mkdirSync(outDir, { recursive: true });
for (const f of readdirSync(outDir)) if (/\.mp3$/.test(f)) rmSync(join(outDir, f));

const timing = {};
let voiceUsed = null;
for (const scene of script.scenes) {
  const text = scene.id === "intro"
    ? `We are entering the ${script.division} division of Cosmo Hacks 2026. ${scene.narration}`
    : scene.narration;
  let res = null;
  for (const v of voiceUsed ? [voiceUsed] : VOICES) {
    for (let attempt = 0; attempt < 8 && !res; attempt++) {
      try { res = await synth(v, text, tmp); voiceUsed = v; }
      catch (e) { console.log("retry", v, scene.id, String(e.message).slice(0, 60)); await new Promise((r) => setTimeout(r, 1500 + attempt * 1000)); }
    }
    if (res) break;
  }
  if (!res) throw new Error("could not synthesize " + scene.id);
  await new Promise((r) => setTimeout(r, 600));
  copyFileSync(join(tmp, "audio.mp3"), join(outDir, scene.id + ".mp3"));
  const display = text.split(/\s+/).filter(Boolean);
  const words = align(display, res.bounds).map((x) => ({ w: x.w, s: +x.s.toFixed(3), e: +x.e.toFixed(3) }));
  const last = words.length ? words[words.length - 1].e : 0;
  timing[scene.id] = { seconds: +Math.max(res.seconds, last + 0.25).toFixed(2), words };
  console.log(scene.id, voiceUsed, timing[scene.id].seconds + "s", words.length, "words /", res.bounds.length, "boundaries");
}
rmSync(tmp, { recursive: true, force: true });
writeFileSync(join(root, "src", "timing.json"), JSON.stringify(timing, null, 1) + "\n");
const total = Object.values(timing).reduce((a, b) => a + b.seconds, 0);
console.log("narration total", total.toFixed(1) + "s", "voice", voiceUsed);
process.exit(0);
