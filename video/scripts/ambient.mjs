// Generates the music bed and sound effects for the video (no downloads, no licences):
//   public/audio/pad.wav    warm slow chord pad, loops through Am - F - C - G
//   public/audio/chime.wav  soft bell strike, played at the start of every scene
//   public/audio/whoosh.wav short filtered-noise sweep for the scene wipes
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

const out = fileURLToPath(new URL("../public/audio/", import.meta.url));
mkdirSync(out, { recursive: true });
const SR = 24000;

function wav(samples) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  for (let i = 0; i < samples.length; i++) buf.writeInt16LE(Math.max(-1, Math.min(1, samples[i])) * 32000, 44 + i * 2);
  return buf;
}

const TAU = Math.PI * 2;
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// --- pad: 4 chords, 8 s each, raised-cosine crossfade, slow tremolo, 140 s long
const CHORDS = [
  [45, 52, 57, 60, 64], // Am
  [41, 48, 53, 57, 60], // F
  [48, 55, 60, 64, 67], // C
  [43, 50, 55, 59, 62], // G
];
const LEN = 140;
const CH = 8;
const pad = new Float32Array(SR * LEN);
for (let i = 0; i < pad.length; i++) {
  const t = i / SR;
  const pos = t / CH;
  const a = Math.floor(pos) % CHORDS.length;
  const b = (a + 1) % CHORDS.length;
  const x = pos - Math.floor(pos);
  const mix = x < 0.75 ? 0 : 0.5 - 0.5 * Math.cos(Math.PI * ((x - 0.75) / 0.25));
  let s = 0;
  for (const [set, w] of [[CHORDS[a], 1 - mix], [CHORDS[b], mix]]) {
    if (w <= 0) continue;
    set.forEach((m, k) => {
      const f = hz(m);
      const trem = 0.8 + 0.2 * Math.sin(TAU * (0.11 + k * 0.017) * t + k);
      s += w * trem * (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * f * 2.003 * t) + 0.12 * Math.sin(TAU * f * 3 * t)) * (k === 0 ? 1.2 : 0.7);
    });
  }
  const fade = Math.min(1, t / 3, (LEN - t) / 4);
  pad[i] = (s / 9) * fade;
}
writeFileSync(join(out, "pad.wav"), wav(pad));

// --- chime: inharmonic bell partials with exponential decay
const chime = new Float32Array(SR * 2.4);
const partials = [[1, 1, 2.2], [2.0, 0.6, 2.8], [2.76, 0.45, 3.4], [5.4, 0.25, 5], [8.93, 0.12, 7]];
for (let i = 0; i < chime.length; i++) {
  const t = i / SR;
  let s = 0;
  for (const [r, a, d] of partials) s += a * Math.sin(TAU * 880 * r * t) * Math.exp(-d * t);
  chime[i] = (s / 2.2) * Math.min(1, t / 0.004);
}
writeFileSync(join(out, "chime.wav"), wav(chime));

// --- whoosh: band-passed noise sweeping upwards, 0.7 s
const wh = new Float32Array(SR * 0.7);
let seed = 7;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
let lp = 0;
let lp2 = 0;
for (let i = 0; i < wh.length; i++) {
  const t = i / SR;
  const k = t / 0.7;
  const cutoff = 0.02 + 0.45 * k * k;
  lp += cutoff * (rnd() - lp);
  lp2 += cutoff * (lp - lp2);
  const env = Math.sin(Math.PI * Math.min(1, k)) ** 2;
  wh[i] = (lp - lp2) * 4 * env;
}
writeFileSync(join(out, "whoosh.wav"), wav(wh));
console.log("wrote pad.wav, chime.wav, whoosh.wav");
