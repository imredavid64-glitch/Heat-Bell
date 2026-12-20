"use client";

import { useEffect } from "react";
import { pageHref, specId, type SchoolSpec } from "@/lib/schoolSpec";
import { useRecents } from "@/lib/store";

/** Remembers that this school was opened, so the home page can offer it again. Renders nothing. */
export function TrackView({ spec }: { spec: SchoolSpec }) {
  const { add } = useRecents();
  const id = specId(spec);
  const href = pageHref(spec);
  useEffect(() => {
    add({ id, name: spec.name, place: spec.place, href });
    // Only when the school changes; `add` is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, href]);
  return null;
}
