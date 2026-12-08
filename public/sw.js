// Minimal offline cache for the admin queue and reports pages only. It does
// NOT make the whole app offline-capable — just enough that a staff member
// who already opened /admin or /admin/reports while online can still view
// (not edit) the last-seen data if the connection drops.
//
// Deliberately network-first: every request goes to the network first so
// data is always fresh when online, and only falls back to the cached copy
// when the network request fails. Never intercepts non-GET requests, so
// writes (status updates, billing, prescriptions, add-patient, etc.) are
// completely untouched by this file.

const CACHE_NAME = "sociocare-offline-v1";

const CACHEABLE_PATHS = new Set([
  "/admin",
  "/admin/reports",
  "/api/admin/me",
  "/api/admin/today",
  "/api/admin/today/qr",
  "/api/admin/reports",
]);

function isCacheable(url) {
  if (url.pathname.startsWith("/_next/static/")) return true;
  return CACHEABLE_PATHS.has(url.pathname);
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (!isCacheable(url)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        throw new Error("Offline and no cached copy available for " + url.pathname);
      })
  );
});

// Staff logging out clears the offline cache, so patient data doesn't linger
// in a shared/public clinic computer's browser after the session ends.
self.addEventListener("message", (event) => {
  if (event.data === "clear-cache") {
    event.waitUntil(caches.delete(CACHE_NAME));
  }
});
