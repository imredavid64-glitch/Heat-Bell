"use client";

import { copyText } from "@/components/CopyButton";
import { useToast } from "@/components/Toast";

/** Share this page: copy the link, send on WhatsApp, or use the phone's share sheet. */
export function ShareBar({ title, text }: { title: string; text: string }) {
  const [toast, show] = useToast();
  const url = () => window.location.href;
  return (
    <>
      <button type="button" className="btn ghost small" onClick={async () => show((await copyText(url())) ? "Link copied" : "Copy failed")}>
        Copy link
      </button>
      <button
        type="button"
        className="btn ghost small"
        onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url()}`)}`, "_blank", "noopener")}
      >
        WhatsApp
      </button>
      <button
        type="button"
        className="btn ghost small"
        onClick={async () => {
          if (navigator.share) {
            try {
              await navigator.share({ title, text, url: url() });
            } catch {
              /* user closed the sheet */
            }
          } else {
            show((await copyText(`${text}\n${url()}`)) ? "Copied (this browser has no share sheet)" : "Copy failed");
          }
        }}
      >
        Share…
      </button>
      {toast}
    </>
  );
}
