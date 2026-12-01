const CACHE_NAME = "snake-hybrid-offline-v34";
const APP_FILES = [
  "/", "/index.html", "/style.css?v=17",
  "/game.js?v=8", "/selection.js?v=1", "/no-zoom.js?v=1",
  "/tetris.css?v=12", "/tetris.js?v=6", "/tetris.html",
  "/manifest.webmanifest", "/snake-hybrid-icon-180x180.png", "/favicon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        await Promise.allSettled(APP_FILES.map(async file => {
          try {
            const response = await fetch(file, { cache: "reload" });
            if (response.ok && !response.redirected && response.type !== "opaqueredirect") {
              await cache.put(file, response);
            }
          } catch (_) {}
        }));
      })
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
      let response = await fetch(request);
      if (response.redirected && response.url) {
        response = await fetch(response.url);
      }
      if (response.ok && !response.redirected && response.type !== "opaqueredirect") {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
      }
      return response;
    } catch (_) {
      return Response.error();
    }
  })());
});
