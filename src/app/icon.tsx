import { ImageResponse } from "next/og";
import { FLAME_PATH } from "@/components/Logo";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#7c2d12", borderRadius: 14 }}>
        <svg width="46" height="46" viewBox="0 0 24 24">
          <path d={FLAME_PATH} fill="#fb923c" />
          <circle cx="12" cy="17.6" r="1.7" fill="#fff8f1" />
        </svg>
      </div>
    ),
    size,
  );
}
