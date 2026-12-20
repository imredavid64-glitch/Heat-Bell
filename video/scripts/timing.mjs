// Reads the narration WAV durations and writes src/timing.json (seconds per scene).
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const root = fileURLToPath(new URL("..", import.meta.url));
const script = JSON.parse(readFileSync(join(root, "src", "script.json"), "utf8"));

function wavSeconds(file) {
  const b = readFileSync(file);
  let p = 12;
  let byteRate = 0;
  while (p + 8 <= b.length) {
    const id = b.toString("ascii", p, p + 4);
    const size = b.readUInt32LE(p + 4);
    if (id === "fmt ") byteRate = b.readUInt32LE(p + 16);
    if (id === "data") return size / byteRate;
    p += 8 + size + (size % 2);
  }
  throw new Error("no data chunk in " + file);
}

const timing = {};
for (const s of script.scenes) {
  const f = join(root, "public", "audio", s.id + ".wav");
  if (!existsSync(f)) throw new Error("missing " + f + " (run npm run narrate)");
  timing[s.id] = Math.round(wavSeconds(f) * 100) / 100;
}
writeFileSync(join(root, "src", "timing.json"), JSON.stringify(timing, null, 2) + "\n");
const total = Object.values(timing).reduce((a, b) => a + b, 0);
console.log(timing, "narration total", total.toFixed(1) + "s");
