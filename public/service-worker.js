const CACHE_NAME = "snake-hybrid-offline-v12";
const APP_FILES = [
  "/",
  "/index.html",
  "/style.css",
  "/style.css?v=9",
  "/game.js?v=6",
  "/selection.js?v=1",
  "/tetris.css?v=1",
  "/tetris.js?v=1",
  "/game.js",
  "/selection.js",
  "/tetris.html",
  "/tetris.css",
  "/tetris.js",
  "/manifest.webmanifest",
  "/snake-hybrid-icon-180x180.png",
  "/favicon.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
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

  // Ranking e envio de pontuações sempre dependem da internet.
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put("/index.html", copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then(cached => cached || caches.match(url.pathname)).then(cached => cached || caches.match("/index.html")).then(cached => cached || Response.error()))
    );
    return;
  }

  if (request.method !== "GET") return;
  if (url.pathname.endsWith(".js") || url.pathname.endsWith(".css")) {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request).then(cached => cached || Response.error()))
    );
    return;
  }
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;
      return fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});