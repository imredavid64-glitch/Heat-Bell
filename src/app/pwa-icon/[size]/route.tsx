import { ImageResponse } from "next/og";
import { FLAME_PATH } from "@/components/Logo";

const SIZES: Record<string, { px: number; maskable: boolean }> = {
  "180": { px: 180, maskable: false },
  "192": { px: 192, maskable: false },
  "512": { px: 512, maskable: false },
  maskable: { px: 512, maskable: true },
};

export function generateStaticParams() {
  return Object.keys(SIZES).map((size) => ({ size }));
}

/** App icons for the installed app. The maskable variant keeps the flame inside the central safe zone. */
export async function GET(_req: Request, ctx: { params: Promise<{ size: string }> }) {
  const spec = SIZES[(await ctx.params).size];
  if (!spec) return new Response("Not found", { status: 404 });
  const { px, maskable } = spec;
  const glyph = Math.round(px * (maskable ? 0.5 : 0.68));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#7c2d12",
          borderRadius: maskable ? 0 : Math.round(px * 0.22),
        }}
      >
        <svg width={glyph} height={glyph} viewBox="0 0 24 24">
          <path d={FLAME_PATH} fill="#fb923c" />
          <circle cx="12" cy="17.6" r="1.7" fill="#fff8f1" />
        </svg>
      </div>
    ),
    { width: px, height: px },
  );
}
