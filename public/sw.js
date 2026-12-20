/* Heat Bell service worker: lets the app open and show the last saved plans with no connection.
 * - build assets: cache first (they are content-hashed)
 * - pages and /api/forecast: network first, falling back to the last copy
 * Nothing is cached for other origins (map tiles, weather APIs are never touched). */
const VERSION = "hb-v1";
const PAGES = `${VERSION}-pages`;
const ASSETS = `${VERSION}-assets`;
const MAX_PAGES = 60;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.addAll(["/offline", "/my"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_PAGES; i++) await cache.delete(keys[i]);
}

async function networkFirst(req, fallbackUrl) {
  const cache = await caches.open(PAGES);
  try {
    const res = await fetch(req);
    if (res.ok && !res.redirected) {
      cache.put(req, res.clone()).then(() => trim(cache));
    }
    return res;
  } catch {
    const hit = await cache.match(req);
    if (hit) return hit;
    if (fallbackUrl) {
      const fb = await cache.match(fallbackUrl);
      if (fb) return fb;
    }
    return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(ASSETS);
  const hit = await cache.match(req);
  const fresh = fetch(req)
    .then((res) => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    })
    .catch(() => hit);
  return hit || fresh;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Client-side navigation fetches (React Server Component payloads) are left to the network;
  // if they fail the app falls back to a normal page load, which is handled below.
  if (req.headers.get("RSC") || url.searchParams.has("_rsc")) return;

  if (url.pathname.startsWith("/_next/static/")) return void e.respondWith(cacheFirst(req));
  if (url.pathname === "/api/forecast") return void e.respondWith(networkFirst(req));
  if (url.pathname.startsWith("/api/")) return;
  if (req.mode === "navigate") return void e.respondWith(networkFirst(req, "/offline"));
  if (/\.(png|svg|ico|woff2?|json|webmanifest)$/.test(url.pathname) || url.pathname.startsWith("/pwa-icon/") || url.pathname === "/icon")
    return void e.respondWith(staleWhileRevalidate(req));
});
