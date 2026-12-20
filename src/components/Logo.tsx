/** Flame mark used in the header and the app icon. Decorative; the brand text carries the name. */
export const FLAME_PATH = "M12 2c.8 3.6 5.2 5.9 5.2 11a5.2 5.2 0 0 1-10.4 0c0-2.2 1-3.7 2.2-4.8.1 2 .9 3 2 3.2-.4-3.9-.5-6.2 1-9.4z";

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="hbflame" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#dc2626" />
          <stop offset=".55" stopColor="#f97316" />
          <stop offset="1" stopColor="#fbbf24" />
        </linearGradient>
      </defs>
      <path d={FLAME_PATH} fill="url(#hbflame)" />
      <circle cx="12" cy="17.6" r="1.7" fill="#fff8f1" opacity=".9" />
    </svg>
  );
}
