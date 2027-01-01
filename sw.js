/**
 * Pixel Turismo — PWA Service Worker (Offline Support)
 * Strategy: Network-First with full precached static fallback.
 * - Online: fetches the latest version and refreshes the cache automatically.
 * - Offline: serves cached assets seamlessly so the full game loads & races without internet.
 */

const CACHE_NAME = "pixel-turismo-v41";

const PRECACHE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./style.css",
  "./assets/logo.svg",
  "./favicon.svg",
  "./favicon-32x32.png",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
  "./src/audio.js",
  "./src/cafe.js",
  "./src/carStories.js",
  "./src/cars.js",
  "./src/dualsense.js",
  "./src/idleGuard.js",
  "./src/leaderboard.js",
  "./src/licenses.js",
  "./src/main.js",
  "./src/math.js",
  "./src/missions.js",
  "./src/physics.js",
  "./src/renderer.js",
  "./src/tracks.js",
  "./src/trophies.js",
  "./src/weekends.js",
  "./src/worldMapData.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(PRECACHE_ASSETS.map((url) => new Request(url, { cache: "reload" })))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok && networkResponse.type === "basic") {
          await cache.put(request, networkResponse.clone());
          if (url.search) {
            // Also refresh query-stripped canonical key for resilient offline module imports
            await cache.put(url.origin + url.pathname, networkResponse.clone());
          }
        }
        return networkResponse;
      } catch (_) {
        const exact = await cache.match(request);
        if (exact) return exact;

        const noQuery = await cache.match(request, { ignoreSearch: true });
        if (noQuery) return noQuery;

        if (request.mode === "navigate") {
          return (await cache.match("./index.html")) || (await cache.match("./"));
        }

        return Response.error();
      }
    })()
  );
});
