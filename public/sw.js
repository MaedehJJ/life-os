/* Life OS service worker (hand-written, no build step).
   - App pages: network first, but if the network hasn't answered in 2.5 s and there's a saved copy, show that
     (a weak morning connection shouldn't leave Today blank); the network answer still refreshes the copy.
   - /_next/static, fonts, icons: cache first (content-hashed).
   - API writes are never intercepted: the page queues them itself (src/lib/sync.ts). */
const VERSION = "v2";
const NAV_TIMEOUT_MS = 2500;
const STATIC_MAX = 250; // hashed chunks pile up with every deploy; keep the newest
const PAGES = `lifeos-pages-${VERSION}`;
const STATIC = `lifeos-static-${VERSION}`;
const PRECACHE = ["/offline", "/icons/icon-192.png", "/icons/icon-512.png"];
const APP_PAGES = ["/today", "/month", "/year", "/more"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(STATIC).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => ![PAGES, STATIC].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const isAppPage = (url) => APP_PAGES.includes(url.pathname) || url.pathname.startsWith("/area/");

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/") || url.pathname.startsWith("/_next/static/media/")) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(STATIC).then((c) => c.put(req, copy)).then(trimStatic); }
        return res;
      })),
    );
    return;
  }

  if (req.mode === "navigate") {
    const network = fetch(req).then((res) => {
      // Only keep real app pages (not sign-in redirects or errors). Key without the query string.
      if (res.ok && !res.redirected && isAppPage(url)) {
        const copy = res.clone();
        caches.open(PAGES).then((c) => c.put(url.pathname, copy));
      }
      return res;
    });
    e.waitUntil(network.then(() => undefined, () => undefined));
    e.respondWith((async () => {
      const saved = isAppPage(url) ? await caches.match(url.pathname) : undefined;
      if (!saved) {
        try { return await network; } catch { return (await caches.match("/offline")) || Response.error(); }
      }
      const slow = new Promise((r) => setTimeout(() => r(null), NAV_TIMEOUT_MS));
      try {
        return (await Promise.race([network, slow])) || saved;
      } catch {
        return saved;
      }
    })());
  }
});

async function trimStatic() {
  const c = await caches.open(STATIC);
  const keys = await c.keys();
  const keep = new Set(PRECACHE.map((p) => new URL(p, self.location.origin).href));
  const extra = keys.filter((k) => !keep.has(k.url));
  await Promise.all(extra.slice(0, Math.max(0, extra.length - STATIC_MAX)).map((k) => c.delete(k)));
}

/* Sign-out: drop the saved copies of personal pages, so the next person on this device can't open them offline. */
self.addEventListener("message", (e) => {
  if (e.data === "clear-pages") e.waitUntil(caches.delete(PAGES));
});
