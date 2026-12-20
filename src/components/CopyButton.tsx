"use client";

import { useToast } from "@/components/Toast";

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export function CopyButton({ text, label, done = "Copied" }: { text: string; label: string; done?: string }) {
  const [toast, show] = useToast();
  return (
    <>
      <button type="button" className="btn ghost small" onClick={async () => show((await copyText(text)) ? done : "Copy failed: select the text and copy it by hand")}>
        {label}
      </button>
      {toast}
    </>
  );
}
