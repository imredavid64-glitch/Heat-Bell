"use client";

import { useTheme, type Theme } from "@/lib/store";

const NEXT: Record<string, Theme> = { system: "light", light: "dark", dark: null };
const LABEL: Record<string, string> = { system: "Auto", light: "Light", dark: "Dark" };
const ICON: Record<string, string> = { system: "◐", light: "☀", dark: "☾" };

/** Auto (follow the device) -> Light -> Dark. Saved in this browser only. */
export function ThemeToggle() {
  const [theme, setTheme] = useTheme();
  const key = theme ?? "system";
  return (
    <button
      type="button"
      className="iconbtn"
      onClick={() => setTheme(NEXT[key])}
      aria-label={`Colour theme: ${LABEL[key]}. Press to change.`}
      title="Colour theme"
    >
      <span aria-hidden="true">{ICON[key]}</span> {LABEL[key]}
    </button>
  );
}
