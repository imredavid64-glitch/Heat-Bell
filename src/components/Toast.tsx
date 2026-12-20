"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** A short message that disappears by itself. Announced politely to screen readers. */
export function useToast(): [React.ReactNode, (msg: string) => void] {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: string) => {
    setMsg(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const node = (
    <div role="status" aria-live="polite">
      {msg && <div className="toast">{msg}</div>}
    </div>
  );
  return [node, show];
}
