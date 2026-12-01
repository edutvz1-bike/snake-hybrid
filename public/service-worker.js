const CACHE_NAME = "snake-hybrid-offline-v16";
const APP_FILES = [
  "/", "/index.html", "/style.css", "/style.css?v=9",
  "/game.js?v=6", "/selection.js?v=1",
  "/tetris.css?v=5", "/tetris.js?v=2",
  "/game.js", "/selection.js", "/tetris.html", "/tetris.css", "/tetris.js",
  "/manifest.webmanifest", "/snake-hybrid-icon-180x180.png", "/favicon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(APP_FILES.map(file => cache.add(file))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || request.method !== "GET") return;

  event.respondWith((async () => {
    const cached = await caches.match(request)
      || await caches.match(url.pathname)
      || (request.mode === "navigate" ? await caches.match("/index.html") : null);
    if (cached) return cached;
    try {
      const response = await fetch(request);
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    } catch (_) {
      return Response.error();
    }
  })());
});
