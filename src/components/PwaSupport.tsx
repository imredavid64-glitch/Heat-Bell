"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/** Registers the service worker (production only, so dev hot reload is never intercepted). */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* offline support is an extra; the app works without it */
    });
  }, []);
  return null;
}

function subscribeOnline(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/** Is the browser connected? Assumes yes on the server and before hydration. */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
}

/** Thin banner shown only while offline. */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div className="offlinebar noprint" role="status">
      You are offline. Pages and forecasts you opened before are shown from this device, each marked with when it was last updated.
    </div>
  );
}

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/** Add-to-home-screen. Uses the browser's install prompt where it exists, and explains the manual route otherwise. */
export function InstallButton() {
  const [evt, setEvt] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setEvt(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    if (window.matchMedia("(display-mode: standalone)").matches) setInstalled(true);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return <p className="muted small">Installed. Heat Bell opens from your home screen and shows your last saved plans without a connection.</p>;
  return (
    <div>
      {evt ? (
        <button
          type="button"
          className="btn small"
          onClick={async () => {
            await evt.prompt();
            await evt.userChoice;
            setEvt(null);
          }}
        >
          Install Heat Bell
        </button>
      ) : null}
      <p className="muted small" style={{ marginBottom: 0 }}>
        {evt
          ? "Adds an app icon and keeps your last forecasts available offline."
          : "To install: use the browser menu, then Install app or Add to Home Screen (on iPhone: Share, then Add to Home Screen)."}
      </p>
    </div>
  );
}
