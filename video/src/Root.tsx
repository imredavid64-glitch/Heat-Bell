import { AbsoluteFill, Audio, Composition, Img, Sequence, interpolate, staticFile, useCurrentFrame, Easing } from "remotion";
import script from "./script.json";
import timing from "./timing.json";

const FPS = script.fps;
const T = timing as Record<string, number>;
const sceneFrames = script.scenes.map((s) => Math.ceil((T[s.id] + script.padSeconds) * FPS));
const TOTAL = sceneFrames.reduce((a, b) => a + b, 0);

const FIRE = "#ff7a2f";
const INK = "#140e0b";

type Scene = (typeof script.scenes)[number];

function Shot({ scene, frames }: { scene: Scene; frames: number }) {
  const f = useCurrentFrame();
  const t = interpolate(f, [0, frames], [0, 1], { easing: Easing.inOut(Easing.ease), extrapolateRight: "clamp" });
  const down = scene.pan === "down";
  const scale = down ? 1.12 : 1 + 0.1 * t;
  const y = down ? interpolate(t, [0, 1], [0, -90]) : 0;
  const fade = interpolate(f, [0, 8, frames - 8, frames], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: INK, opacity: fade }}>
      <AbsoluteFill style={{ transform: `translateY(${y}px) scale(${scale})`, transformOrigin: "50% 30%" }}>
        <Img src={staticFile(`shots/${scene.shot}`)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
}

function Caption({ scene, frames }: { scene: Scene; frames: number }) {
  const f = useCurrentFrame();
  const inn = interpolate(f, [10, 28], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const out = interpolate(f, [frames - 14, frames - 4], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const o = Math.min(inn, out);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", opacity: o, transform: `translateY(${(1 - inn) * 24}px)` }}>
      <div style={{ background: "linear-gradient(0deg, rgba(20,14,11,.94) 0%, rgba(20,14,11,.82) 65%, rgba(20,14,11,0) 100%)", padding: "110px 96px 56px" }}>
        <div style={{ borderLeft: `10px solid ${FIRE}`, paddingLeft: 28 }}>
          <div style={{ fontFamily: "Segoe UI, Arial, sans-serif", fontWeight: 800, fontSize: 64, color: "#fff", letterSpacing: -1 }}>{scene.caption}</div>
          <div style={{ fontFamily: "Segoe UI, Arial, sans-serif", fontSize: 34, color: "#ffd9bf", marginTop: 6 }}>{scene.sub}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
}

/** The division badge: required by the event to be stated first, so it is also shown on screen. */
function DivisionBadge({ frames }: { frames: number }) {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 10, frames - 12, frames], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", top: 40, right: 56, opacity: o, background: FIRE, color: INK, fontFamily: "Segoe UI, Arial, sans-serif", fontWeight: 800, fontSize: 34, padding: "14px 28px", borderRadius: 999 }}>
      Cosmo Hacks 2026 · {script.division} division
    </div>
  );
}

function EndCard({ frames }: { frames: number }) {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const row = { fontFamily: "Segoe UI, Arial, sans-serif", color: "#ffd9bf", fontSize: 40, marginTop: 14 } as const;
  void frames;
  return (
    <AbsoluteFill style={{ opacity: o, background: "radial-gradient(circle at 70% 20%, #c24a10 0%, #5c1c08 45%, #140e0b 100%)", justifyContent: "center", alignItems: "center", textAlign: "center" }}>
      <div style={{ fontFamily: "Segoe UI, Arial, sans-serif", fontWeight: 800, fontSize: 130, color: "#fff", letterSpacing: -3 }}>Heat Bell</div>
      <div style={{ ...row, color: "#fff", fontSize: 46, marginTop: 4 }}>Will it be too hot for school today?</div>
      <div style={{ ...row, marginTop: 56, fontSize: 52, color: FIRE, fontWeight: 700 }}>{script.links.live}</div>
      <div style={row}>{script.links.repo}</div>
      <div style={{ ...row, fontSize: 28, marginTop: 70, opacity: 0.8 }}>
        Weather and air quality: Open-Meteo.com (CC BY 4.0) · Map © OpenStreetMap contributors · Built with Claude Code
      </div>
    </AbsoluteFill>
  );
}

const END_SECONDS = 3.5;

function HeatBell() {
  let start = 0;
  return (
    <AbsoluteFill style={{ background: INK }}>
      {script.scenes.map((s, i) => {
        const frames = sceneFrames[i];
        const from = start;
        start += frames;
        return (
          <Sequence key={s.id} from={from} durationInFrames={frames} name={s.id}>
            <Shot scene={s} frames={frames} />
            <Caption scene={s} frames={frames} />
            {s.id === "intro" ? <DivisionBadge frames={frames} /> : null}
            <Sequence from={6}>
              <Audio src={staticFile(`audio/${s.id}.wav`)} />
            </Sequence>
          </Sequence>
        );
      })}
      <Sequence from={TOTAL} durationInFrames={Math.round(END_SECONDS * FPS)} name="end">
        <EndCard frames={Math.round(END_SECONDS * FPS)} />
      </Sequence>
    </AbsoluteFill>
  );
}

export function Root() {
  return <Composition id="HeatBell" component={HeatBell} durationInFrames={TOTAL + Math.round(END_SECONDS * FPS)} fps={FPS} width={1920} height={1080} />;
}
