import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, Easing } from "remotion";
import script from "./script.json";
import timing from "./timing.json";
import { visuals, type At, type Card, type Hl } from "./visuals";

export const FPS = script.fps;
const LEAD = 12; // frames of quiet before each scene's narration
const END_FRAMES = Math.round(6 * FPS);
const WIPE_IN = 10;
const WIPE_OUT = 18;

type Word = { w: string; s: number; e: number };
const T = timing as unknown as Record<string, { seconds: number; words: Word[] }>;
type Scene = (typeof script.scenes)[number];

const sceneFrames = script.scenes.map((s) => LEAD + Math.ceil((T[s.id].seconds + script.padSeconds) * FPS));
const starts = sceneFrames.map((_, i) => sceneFrames.slice(0, i).reduce((a, b) => a + b, 0));
const END_START = sceneFrames.reduce((a, b) => a + b, 0);
export const TOTAL_FRAMES = END_START + END_FRAMES;

const FIRE = "#ff7a2f";
const EMBER = "#ffb066";
const INK = "#140e0b";
const PAPER = "#fff4ea";
const MUTED = "#d9c4b6";
const FONT = "'Segoe UI Variable Display', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const easeOut = Easing.out(Easing.cubic);

// ---------------------------------------------------------------- timing helpers

const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Seconds into the narration at which `at` happens (a word match, or a fraction of the scene). */
function when(scene: Scene, at: At): number {
  const { words, seconds } = T[scene.id];
  if (typeof at === "number") return at * seconds;
  const re = new RegExp(`^(?:${at})`, "i");
  const hit = words.find((w) => re.test(norm(w.w)));
  return hit ? Math.max(0, hit.s - 0.08) : 0.3 * seconds;
}

const toFrame = (secs: number) => LEAD + Math.round(secs * FPS);

// ---------------------------------------------------------------- background

function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const EMBERS = Array.from({ length: 54 }, (_, i) => ({
  x: rand(i + 1) * 1920,
  speed: 28 + rand(i + 50) * 70,
  size: 2 + rand(i + 99) * 5,
  phase: rand(i + 7) * 6.28,
  off: rand(i + 3) * 1300,
  sway: 14 + rand(i + 21) * 34,
}));

function Background() {
  const f = useCurrentFrame();
  const t = f / FPS;
  const gx = 18 + Math.sin(t * 0.25) * 8;
  const gy = 108 + Math.cos(t * 0.2) * 6;
  return (
    <AbsoluteFill style={{ background: INK }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1200px 800px at ${gx}% ${gy}%, rgba(255,106,28,.34), rgba(255,106,28,0) 62%), radial-gradient(900px 700px at ${88 - Math.sin(t * 0.3) * 6}% -8%, rgba(190,40,30,.30), rgba(190,40,30,0) 60%), linear-gradient(180deg, rgba(20,14,11,0) 55%, rgba(60,22,8,.55) 100%)`,
        }}
      />
      {/* faint dot grid */}
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.055) 1.4px, transparent 1.6px)", backgroundSize: "44px 44px", backgroundPosition: `${(t * 6) % 44}px 0`, maskImage: "linear-gradient(180deg, rgba(0,0,0,.9), rgba(0,0,0,.1))", WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,.9), rgba(0,0,0,.1))" }} />
      {EMBERS.map((e, i) => {
        const travel = (t * e.speed + e.off) % 1300;
        const y = 1140 - travel;
        const x = e.x + Math.sin(t * 0.9 + e.phase) * e.sway;
        const life = travel / 1300;
        const o = Math.min(1, travel / 120) * (1 - life) * (0.55 + 0.45 * Math.sin(t * 5 + e.phase));
        return (
          <div
            key={i}
            style={{ position: "absolute", left: x, top: y, width: e.size, height: e.size, borderRadius: "50%", background: i % 3 === 0 ? EMBER : FIRE, opacity: Math.max(0, o) * 0.85, boxShadow: `0 0 ${e.size * 3}px ${e.size}px rgba(255,122,47,.45)` }}
          />
        );
      })}
    </AbsoluteFill>
  );
}

// ---------------------------------------------------------------- bell + top bar

function BellIcon({ size, angle = 0, color = FIRE }: { size: number; angle?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${angle}deg)`, transformOrigin: "50% 8%", overflow: "visible" }}>
      <path d="M12 2a1.5 1.5 0 0 1 1.5 1.5v.6A6 6 0 0 1 18 10v4l2 3H4l2-3v-4a6 6 0 0 1 4.5-5.9v-.6A1.5 1.5 0 0 1 12 2z" fill={color} />
      <circle cx="12" cy="20" r="2" fill={color} />
    </svg>
  );
}

function TopBar() {
  const f = useCurrentFrame();
  const idx = Math.max(0, starts.findIndex((s, i) => f >= s && (i === starts.length - 1 || f < starts[i + 1])));
  const since = (f - starts[idx]) / FPS;
  const ring = 24 * Math.exp(-2.4 * since) * Math.sin(since * 15) + Math.sin(f / 38) * 2;
  const hide = interpolate(f, [END_START - 10, END_START + 4], [1, 0], clamp);
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 34, height: 64, display: "flex", alignItems: "center", justifyContent: "space-between", opacity: hide }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <BellIcon size={46} angle={ring} />
        <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 36, color: PAPER, letterSpacing: -0.5 }}>Heat Bell</div>
        <div style={{ marginLeft: 8, fontFamily: FONT, fontSize: 20, color: MUTED, letterSpacing: 2.5, textTransform: "uppercase", opacity: 0.8 }}>Cosmo Hacks 2026</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        {script.scenes.map((s, i) => {
          const on = i === idx;
          const done = i < idx;
          const grow = on ? interpolate(since, [0, 0.35], [10, 46], { ...clamp, easing: easeOut }) : 10;
          return <div key={s.id} style={{ width: grow, height: 10, borderRadius: 5, background: on ? FIRE : done ? "rgba(255,122,47,.6)" : "rgba(255,255,255,.2)" }} />;
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- wipes

function Wipes() {
  const f = useCurrentFrame();
  const bounds = [...starts.slice(1), END_START];
  const b = bounds.find((x) => f >= x - WIPE_IN && f < x + WIPE_OUT);
  if (b === undefined) return null;
  const p = f - (b - WIPE_IN);
  const x = p < WIPE_IN ? interpolate(p, [0, WIPE_IN], [-2500, 0], { easing: Easing.in(Easing.cubic) }) : interpolate(p - WIPE_IN, [0, WIPE_OUT], [0, 2500], { easing: Easing.out(Easing.cubic) });
  const trail = x - 150;
  return (
    <AbsoluteFill style={{ overflow: "hidden", pointerEvents: "none" }}>
      <div style={{ position: "absolute", top: -50, bottom: -50, left: -300, width: 2500, transform: `translateX(${trail}px) skewX(-14deg)`, background: "rgba(255,176,102,.55)" }} />
      <div style={{ position: "absolute", top: -50, bottom: -50, left: -300, width: 2500, transform: `translateX(${x}px) skewX(-14deg)`, background: `linear-gradient(100deg, #ff9a3c, ${FIRE} 45%, #c2410c)`, boxShadow: "0 0 90px rgba(255,122,47,.6)" }}>
        <div style={{ position: "absolute", right: 80, top: 0, bottom: 0, width: 14, background: "rgba(20,14,11,.35)" }} />
      </div>
    </AbsoluteFill>
  );
}

// ---------------------------------------------------------------- left column

function Eyebrow({ idx, tag }: { idx: number; tag: string }) {
  const f = useCurrentFrame();
  const s = spring({ frame: f - 3, fps: FPS, config: { damping: 20, stiffness: 120 } });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 14, opacity: s, transform: `translateX(${(1 - s) * -30}px)`, marginBottom: 14 }}>
      <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 22, color: INK, background: FIRE, borderRadius: 8, padding: "3px 12px" }}>{String(idx + 1).padStart(2, "0")}</div>
      <div style={{ fontFamily: FONT, fontWeight: 700, fontSize: 24, color: EMBER, letterSpacing: 3.5, textTransform: "uppercase" }}>{tag}</div>
    </div>
  );
}

function Caption({ scene, big }: { scene: Scene; big: boolean }) {
  const f = useCurrentFrame();
  const words = scene.caption.split(" ");
  return (
    <div style={{ display: "flex", flexWrap: "wrap", columnGap: big ? 26 : 18, rowGap: 0, fontFamily: FONT, fontWeight: 800, fontSize: big ? 128 : 66, lineHeight: 1.04, letterSpacing: big ? -3 : -1.2 }}>
      {words.map((w, i) => {
        const s = spring({ frame: f - 8 - i * 4, fps: FPS, config: { damping: 14, stiffness: 140 } });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: Math.min(1, s * 1.4),
              transform: `translateY(${(1 - s) * 46}px) rotate(${(1 - s) * 4}deg)`,
              ...(big ? { background: `linear-gradient(180deg, #ffd9a8, ${FIRE} 80%)`, WebkitBackgroundClip: "text", color: "transparent" } : { color: PAPER }),
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
}

function CardView({ card, start }: { card: Card; start: number }) {
  const f = useCurrentFrame();
  const s = spring({ frame: f - start, fps: FPS, config: { damping: 15, stiffness: 150 } });
  if (f < start) return null;
  const color = card.color ?? FIRE;
  const count = interpolate(f - start, [0, 28], [0, 1], { ...clamp, easing: easeOut });
  const hasValue = card.value !== undefined;
  const shown = hasValue ? (card.value! * count).toFixed(card.decimals ?? 0) : "";
  const pulse = 1 + 0.05 * Math.exp(-(f - start) / 8) * Math.sin((f - start) * 0.9);
  return (
    <div
      style={{
        opacity: Math.min(1, s * 1.5),
        transform: `translateX(${(1 - s) * -70}px) scale(${(0.94 + 0.06 * s) * pulse})`,
        transformOrigin: "left center",
        display: "flex",
        alignItems: "center",
        gap: 18,
        padding: hasValue ? "10px 24px" : "15px 24px",
        borderRadius: 16,
        background: "linear-gradient(90deg, rgba(255,255,255,.10), rgba(255,255,255,.04))",
        borderLeft: `7px solid ${color}`,
        boxShadow: `0 10px 30px rgba(0,0,0,.35), inset 0 0 0 1px rgba(255,255,255,.06)`,
        fontFamily: FONT,
        width: "fit-content",
        maxWidth: 600,
      }}
    >
      {hasValue ? (
        <>
          <div style={{ fontWeight: 800, fontSize: 54, color, lineHeight: 1, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
            {card.prefix}
            {shown}
            {card.suffix}
          </div>
          {card.label && <div style={{ fontWeight: 600, fontSize: 24, color: MUTED, lineHeight: 1.15 }}>{card.label}</div>}
        </>
      ) : (
        <div style={{ fontWeight: 650, fontSize: 30, color: PAPER, lineHeight: 1.15 }}>{card.text}</div>
      )}
    </div>
  );
}

function DivisionBadge() {
  const f = useCurrentFrame();
  const s = spring({ frame: f - 2, fps: FPS, config: { damping: 16, stiffness: 120 } });
  const glow = 0.5 + 0.5 * Math.sin(f / 9);
  return (
    <div style={{ opacity: s, transform: `translateY(${(1 - s) * -24}px) scale(${0.95 + 0.05 * s})`, transformOrigin: "left center", marginBottom: 20, padding: "14px 24px", borderRadius: 18, border: `2px solid rgba(255,122,47,${0.5 + glow * 0.4})`, background: "rgba(255,122,47,.12)", boxShadow: `0 0 ${20 + glow * 24}px rgba(255,122,47,.28)`, fontFamily: FONT, width: "fit-content" }}>
      <div style={{ fontWeight: 700, fontSize: 18, letterSpacing: 4, color: EMBER, textTransform: "uppercase" }}>Cosmo Hacks 2026</div>
      <div style={{ fontWeight: 800, fontSize: 34, color: PAPER, marginTop: 2 }}>{script.division} division</div>
    </div>
  );
}

function LeftColumn({ scene, idx }: { scene: Scene; idx: number }) {
  const f = useCurrentFrame();
  const v = visuals[scene.id];
  const intro = scene.id === "intro";
  const subIn = spring({ frame: f - 26, fps: FPS, config: { damping: 20, stiffness: 110 } });
  const bar = interpolate(f, [12, 40], [0, 1], { ...clamp, easing: easeOut });
  return (
    <div style={{ position: "absolute", left: 80, top: intro ? 128 : 150, width: 590 }}>
      {intro ? <DivisionBadge /> : <Eyebrow idx={idx} tag={v.tag} />}
      <Caption scene={scene} big={intro} />
      <div style={{ height: 5, width: 140 * bar, borderRadius: 3, background: `linear-gradient(90deg, ${FIRE}, ${EMBER})`, margin: "16px 0 14px", boxShadow: "0 0 18px rgba(255,122,47,.6)" }} />
      <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: intro ? 34 : 28, color: MUTED, lineHeight: 1.25, opacity: subIn, transform: `translateY(${(1 - subIn) * 16}px)`, marginBottom: 22, maxWidth: 560 }}>{scene.sub}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {v.cards.map((c, i) => (
          <CardView key={i} card={c} start={toFrame(when(scene, c.at))} />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- screenshot in a browser frame

const VW = 1140;
const VH = 641;
const BAR = 44;
const FX = 700;
const FY = 122;
const S = VW / 1920;

function HighlightView({ hl, start, end }: { hl: Hl; start: number; end: number }) {
  const f = useCurrentFrame();
  if (f < start || f > end) return null;
  const local = f - start;
  const pop = spring({ frame: local, fps: FPS, config: { damping: 15, stiffness: 160 } });
  const draw = interpolate(local, [0, 16], [0, 1], { ...clamp, easing: easeOut });
  const out = interpolate(f, [end - 10, end], [1, 0], clamp);
  const color = hl.color ?? "#ffb347";
  const spot = hl.spot !== false;
  const pad = 10;
  const w = hl.w + pad * 2;
  const h = hl.h + pad * 2;
  const r = hl.round ? Math.min(w, h) / 2 : 18;
  const labelAbove = hl.y > 90;
  return (
    <div style={{ position: "absolute", left: hl.x - pad, top: hl.y - pad, width: w, height: h, opacity: out, transform: `scale(${0.96 + 0.04 * pop})`, transformOrigin: "center" }}>
      {spot && <div style={{ position: "absolute", inset: 0, borderRadius: r, boxShadow: `0 0 0 4000px rgba(12,7,5,${0.5 * draw})` }} />}
      <svg width={w} height={h} style={{ position: "absolute", inset: 0, overflow: "visible", filter: `drop-shadow(0 0 14px ${color})` }}>
        <rect x={4} y={4} width={w - 8} height={h - 8} rx={r} ry={r} fill={`${color}22`} stroke={color} strokeWidth={8} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - draw} strokeLinecap="round" />
      </svg>
      {hl.label && (
        <div
          style={{
            position: "absolute",
            left: 0,
            [labelAbove ? "bottom" : "top"]: h + 8,
            transform: `translateY(${(1 - pop) * (labelAbove ? 20 : -20)}px)`,
            opacity: Math.min(1, pop * 1.6),
            background: color,
            color: INK,
            fontFamily: FONT,
            fontWeight: 800,
            fontSize: 38,
            padding: "6px 22px",
            borderRadius: 999,
            whiteSpace: "nowrap",
            boxShadow: "0 8px 24px rgba(0,0,0,.45)",
          }}
        >
          {hl.label}
        </div>
      )}
    </div>
  );
}

function BrowserShot({ scene, frames }: { scene: Scene; frames: number }) {
  const f = useCurrentFrame();
  const v = visuals[scene.id];
  const enter = spring({ frame: f - 2, fps: FPS, config: { damping: 17, stiffness: 85 } });
  const p = interpolate(f, [0, frames], [0, 1], { ...clamp, easing: Easing.inOut(Easing.ease) });
  const [a, b] = v.focus;
  const k = a[0] + (b[0] - a[0]) * p;
  const cx = a[1] + (b[1] - a[1]) * p;
  const cy = a[2] + (b[2] - a[2]) * p;
  const tx = Math.min(0, Math.max(VW - VW * k, VW / 2 - cx * VW * k));
  const ty = Math.min(0, Math.max(VH - VH * k, VH / 2 - cy * VH * k));

  // Highlights: each lasts until its own duration or until the next one begins.
  const starts_ = v.hl.map((h) => toFrame(when(scene, h.at)));
  const windows = v.hl.map((h, i) => {
    const nextSpot = v.hl.findIndex((o, j) => j > i && o.spot !== false && h.spot !== false && starts_[j] > starts_[i]);
    const hardEnd = nextSpot >= 0 ? starts_[nextSpot] + 4 : Infinity;
    return Math.min(starts_[i] + Math.round((h.dur ?? 3.2) * FPS), hardEnd, frames - 2);
  });

  const bob = Math.sin(f / 50) * 5;
  return (
    <div style={{ position: "absolute", left: FX, top: FY, width: VW, height: VH + BAR, opacity: Math.min(1, enter * 1.5), transform: `perspective(2600px) translate3d(${(1 - enter) * 170}px, ${bob}px, 0) rotateY(${-3 - (1 - enter) * 9}deg) scale(${0.93 + 0.07 * enter})`, transformOrigin: "30% 50%" }}>
      <div style={{ position: "absolute", inset: -2, borderRadius: 22, boxShadow: "0 40px 90px rgba(0,0,0,.65), 0 0 70px rgba(255,122,47,.28)" }} />
      <div style={{ position: "absolute", inset: 0, borderRadius: 20, overflow: "hidden", background: "#1a120e", border: "1px solid rgba(255,255,255,.14)" }}>
        <div style={{ height: BAR, display: "flex", alignItems: "center", gap: 10, padding: "0 18px", background: "linear-gradient(180deg, #2a1d17, #20150f)", borderBottom: "1px solid rgba(255,255,255,.08)" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <div key={c} style={{ width: 13, height: 13, borderRadius: "50%", background: c }} />
          ))}
          <div style={{ marginLeft: 14, flex: 1, height: 26, borderRadius: 13, background: "rgba(255,255,255,.08)", display: "flex", alignItems: "center", padding: "0 14px", fontFamily: FONT, fontSize: 16, color: MUTED, whiteSpace: "nowrap", overflow: "hidden" }}>
            <span style={{ color: "#4caf50", marginRight: 8 }}>&#9679;</span>
            {v.url}
          </div>
        </div>
        <div style={{ position: "relative", width: VW, height: VH, overflow: "hidden", background: INK }}>
          <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transformOrigin: "0 0", transform: `translate(${tx}px, ${ty}px) scale(${k * S})` }}>
            <Img src={staticFile(`shots/${scene.shot}`)} style={{ width: 1920, height: 1080, display: "block" }} />
            {v.hl.map((h, i) => (
              <HighlightView key={i} hl={h} start={starts_[i]} end={windows[i]} />
            ))}
          </div>
          {/* soft top sheen */}
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(125deg, rgba(255,255,255,.07), rgba(255,255,255,0) 28%)", pointerEvents: "none" }} />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- karaoke subtitles

type Chunk = { words: Word[]; s: number; e: number };

function chunkWords(words: Word[]): Chunk[] {
  const out: Chunk[] = [];
  let cur: Word[] = [];
  const flush = () => {
    if (cur.length) out.push({ words: cur, s: cur[0].s, e: cur[cur.length - 1].e });
    cur = [];
  };
  for (const w of words) {
    cur.push(w);
    const hard = /[.?!]$/.test(w.w);
    const soft = /[,:;]$/.test(w.w);
    if (hard || (soft && cur.length >= 4) || cur.length >= 9) flush();
  }
  flush();
  return out;
}

const CHUNKS: Record<string, Chunk[]> = Object.fromEntries(script.scenes.map((s) => [s.id, chunkWords(T[s.id].words)]));

function Subtitles({ scene, frames }: { scene: Scene; frames: number }) {
  const f = useCurrentFrame();
  const t = (f - LEAD) / FPS;
  const chunks = CHUNKS[scene.id];
  const i = chunks.findIndex((c, j) => t >= c.s - 0.2 && (j === chunks.length - 1 ? t < c.e + 0.7 : t < chunks[j + 1].s - 0.2));
  if (i < 0) return null;
  const c = chunks[i];
  const age = (t - (c.s - 0.2)) * FPS;
  const inn = interpolate(age, [0, 6], [0, 1], { ...clamp, easing: easeOut });
  const last = i === chunks.length - 1;
  const out = last ? interpolate(t, [c.e + 0.35, c.e + 0.7], [1, 0], clamp) : 1;
  void frames;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 58, display: "flex", justifyContent: "center", opacity: inn * out, transform: `translateY(${(1 - inn) * 18}px)` }}>
      <div style={{ maxWidth: 1500, minHeight: 66, padding: "18px 42px", borderRadius: 26, background: "rgba(20,14,11,.78)", border: "1px solid rgba(255,255,255,.12)", boxShadow: "0 18px 50px rgba(0,0,0,.5)", fontFamily: FONT, fontWeight: 600, fontSize: 46, lineHeight: 1.22, textAlign: "center", letterSpacing: -0.3 }}>
        {c.words.map((w, k) => {
          const spoken = t >= w.s;
          const now = t >= w.s && t < w.e + 0.05;
          const pop = now ? 1 + 0.07 * Math.sin(Math.PI * Math.min(1, (t - w.s) / Math.max(0.12, w.e - w.s))) : 1;
          return (
            <span key={k} style={{ display: "inline-block", marginRight: k === c.words.length - 1 ? 0 : 13, color: now ? EMBER : spoken ? PAPER : "rgba(255,244,234,.36)", transform: `scale(${pop})`, textShadow: now ? "0 0 22px rgba(255,122,47,.75)" : "none" }}>
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- scene + end card

function SceneView({ scene, idx, frames }: { scene: Scene; idx: number; frames: number }) {
  return (
    <AbsoluteFill>
      <LeftColumn scene={scene} idx={idx} />
      <BrowserShot scene={scene} frames={frames} />
      <Subtitles scene={scene} frames={frames} />
      <Sequence from={LEAD}>
        <Audio src={staticFile(`audio/${scene.id}.mp3`)} />
      </Sequence>
      <Sequence from={3}>
        <Audio src={staticFile("audio/chime.wav")} volume={0.2} />
      </Sequence>
    </AbsoluteFill>
  );
}

function EndCard() {
  const f = useCurrentFrame();
  const sp = (d: number) => spring({ frame: f - d, fps: FPS, config: { damping: 15, stiffness: 110 } });
  const title = sp(6);
  const l1 = sp(40);
  const l2 = sp(52);
  const badge = sp(24);
  const shot = sp(10);
  const ring = 26 * Math.exp(-1.6 * (f / FPS)) * Math.sin((f / FPS) * 13) + Math.sin(f / 30) * 2;
  const fadeOut = interpolate(f, [END_FRAMES - 24, END_FRAMES - 2], [1, 0], clamp);
  const link = (label: string, value: string, s: number, color: string) => (
    <div style={{ opacity: s, transform: `translateX(${(1 - s) * -60}px)`, display: "flex", alignItems: "baseline", gap: 18, fontFamily: FONT }}>
      <div style={{ width: 150, fontWeight: 700, fontSize: 22, letterSpacing: 3, textTransform: "uppercase", color }}>{label}</div>
      <div style={{ fontWeight: 700, fontSize: 40, color: PAPER }}>{value}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Sequence from={4}>
        <Audio src={staticFile("audio/chime.wav")} volume={0.3} />
      </Sequence>
      <div style={{ position: "absolute", left: 110, top: 150, width: 960 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, opacity: title, transform: `translateY(${(1 - title) * 50}px) scale(${0.92 + 0.08 * title})`, transformOrigin: "left center" }}>
          <BellIcon size={150} angle={ring} />
          <div style={{ fontFamily: FONT, fontWeight: 800, fontSize: 170, letterSpacing: -5, lineHeight: 1, background: `linear-gradient(180deg, #ffe0b8, ${FIRE} 85%)`, WebkitBackgroundClip: "text", color: "transparent" }}>Heat Bell</div>
        </div>
        <div style={{ fontFamily: FONT, fontWeight: 500, fontSize: 42, color: MUTED, margin: "22px 0 40px", opacity: title }}>Will it be too hot for school today?</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {link("Try it", script.links.live, l1, FIRE)}
          {link("Code", script.links.repo, l2, EMBER)}
        </div>
        <div style={{ marginTop: 44, opacity: badge, transform: `translateY(${(1 - badge) * 30}px)`, width: "fit-content", padding: "14px 26px", borderRadius: 18, border: "2px solid rgba(255,122,47,.7)", background: "rgba(255,122,47,.12)", fontFamily: FONT }}>
          <div style={{ fontWeight: 700, fontSize: 18, letterSpacing: 4, color: EMBER, textTransform: "uppercase" }}>Cosmo Hacks 2026 · Tech for Student &amp; Community Life</div>
          <div style={{ fontWeight: 800, fontSize: 34, color: PAPER, marginTop: 4 }}>{script.division} division</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 1090, top: 190, width: 720, height: 405 + 36, opacity: shot, transform: `perspective(2200px) rotateY(${-12 + (1 - shot) * -10}deg) rotateX(3deg) translateY(${Math.sin(f / 40) * 6 + (1 - shot) * 80}px)`, borderRadius: 18, overflow: "hidden", border: "1px solid rgba(255,255,255,.16)", boxShadow: "0 40px 90px rgba(0,0,0,.65), 0 0 70px rgba(255,122,47,.3)", background: "#1a120e" }}>
        <div style={{ height: 36, display: "flex", alignItems: "center", gap: 8, padding: "0 14px", background: "#2a1d17" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <div key={c} style={{ width: 11, height: 11, borderRadius: "50%", background: c }} />
          ))}
        </div>
        <Img src={staticFile("shots/map.png")} style={{ width: 720, height: 405, display: "block" }} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, textAlign: "center", fontFamily: FONT, fontSize: 26, color: MUTED, letterSpacing: 1, opacity: sp(70) }}>
        Next.js · TypeScript · Open-Meteo · Leaflet · Vitest · Built with Claude Code
      </div>
    </AbsoluteFill>
  );
}

// ---------------------------------------------------------------- composition

export function HeatBell() {
  return (
    <AbsoluteFill style={{ background: INK }}>
      <Background />
      {script.scenes.map((scene, i) => (
        <Sequence key={scene.id} from={starts[i]} durationInFrames={sceneFrames[i]}>
          <SceneView scene={scene} idx={i} frames={sceneFrames[i]} />
        </Sequence>
      ))}
      <Sequence from={END_START} durationInFrames={END_FRAMES}>
        <EndCard />
      </Sequence>
      <TopBar />
      <Wipes />
      {[...starts.slice(1), END_START].map((b) => (
        <Sequence key={b} from={b - WIPE_IN - 2} durationInFrames={Math.round(0.8 * FPS)}>
          <Audio src={staticFile("audio/whoosh.wav")} volume={0.22} />
        </Sequence>
      ))}
      <Audio src={staticFile("audio/pad.wav")} volume={(fr) => interpolate(fr, [0, 45, TOTAL_FRAMES - 100, TOTAL_FRAMES], [0, 0.16, 0.16, 0], clamp)} />
    </AbsoluteFill>
  );
}
