"use client";

import { isSaved, type SchoolSpec } from "@/lib/schoolSpec";
import { specId } from "@/lib/schoolSpec";
import { useSaved } from "@/lib/store";
import { useToast } from "@/components/Toast";

/** Save or unsave this school in this browser (localStorage). */
export function SaveButton({ spec }: { spec: SchoolSpec }) {
  const { saved, save, remove } = useSaved();
  const [toast, show] = useToast();
  const on = isSaved(saved, spec);
  return (
    <>
      <button
        type="button"
        className="btn ghost small"
        aria-pressed={on}
        onClick={() => {
          if (on) {
            remove(specId(spec));
            show("Removed from My schools");
          } else {
            show(save(spec) ? "Saved to My schools (this browser only)" : "Could not save: browser storage is blocked");
          }
        }}
      >
        <span aria-hidden="true">{on ? "★" : "☆"}</span> {on ? "Saved" : "Save school"}
      </button>
      {toast}
    </>
  );
}
