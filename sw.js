const VERSION = "1.0.0";
const CACHE = "trot-douillet-" + VERSION;

const PRECACHE = [
  "./",
  "./index.html",
  "./css/style.css",
  "./js/app.js",
  "./js/rules.js",
  "./js/board.js",
  "./js/ai.js",
  "./js/audio.js",
  "./manifest.webmanifest",
  "./version.json",
  "./assets/fonts/fonts.css",
  "./assets/fonts/font-1.ttf",
  "./assets/fonts/font-2.ttf",
  "./assets/fonts/font-3.ttf",
  "./assets/fonts/font-4.ttf",
  "./assets/fonts/font-5.ttf",
  "./assets/fonts/font-6.ttf",
  "./assets/fonts/font-7.ttf",
  "./assets/fonts/font-8.ttf",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).catch(() => {})
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.pathname.endsWith("version.json")) {
    event.respondWith(fetch(req).catch(() => caches.match(req)));
    return;
  }
  // Network-first for HTML / JS / CSS to pick up updates, fallback to cache
  const isNav = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");
  const isCode = /\.(js|css|webmanifest)$/.test(url.pathname) || isNav;
  if (isCode) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req, copy));
      return res;
    }))
  );
});
