"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { isLang, type Lang } from "@/lib/i18n/alerts";
import { usePrefs } from "@/lib/store";

/**
 * Remembers the alert language the reader picked and opens school pages in it next time.
 * An explicit ?lang= in the address always wins and becomes the new preference.
 * Renders nothing.
 */
export function LangMemory({ lang }: { lang: Lang }) {
  const { prefs, set } = usePrefs();
  const router = useRouter();
  const path = usePathname();

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const asked = q.get("lang");
    if (isLang(asked)) {
      if (prefs.lang !== asked) set({ lang: asked });
      return;
    }
    if (prefs.lang && prefs.lang !== lang) {
      q.set("lang", prefs.lang);
      router.replace(`${path}?${q.toString()}`, { scroll: false });
    }
  }, [prefs.lang, lang, path, router, set]);

  return null;
}
