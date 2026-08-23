/* OrbitLine caches public, identity-free application assets only. */
const CACHE_PREFIX = "orbitline-static-";
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const PRECACHE_URLS = [
  "/favicon.png",
  "/icon-192.png",
  "/icon-512.png",
  "/manifest.webmanifest",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME,
            )
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isCacheableStaticAsset(url) {
  if (url.origin !== self.location.origin) return false;
  if (url.search) return false;
  if (PRECACHE_URLS.includes(url.pathname)) return true;
  return url.pathname.startsWith("/_next/static/");
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Navigations, API calls, credentials, and mutations always go to the network.
  if (
    request.method !== "GET" ||
    request.mode === "navigate" ||
    url.pathname === "/api" ||
    url.pathname.startsWith("/api/") ||
    request.headers.has("authorization") ||
    !isCacheableStaticAsset(url)
  ) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async (cache) => {
      const cached = await cache.match(request);
      if (cached) return cached;

      const response = await fetch(request);
      const cacheControl = response.headers.get("cache-control") ?? "";
      const vary = response.headers.get("vary") ?? "";
      const canStore =
        response.ok &&
        response.type === "basic" &&
        !response.redirected &&
        !/\b(?:private|no-cache|no-store)\b/i.test(cacheControl) &&
        vary.trim() !== "*" &&
        !response.headers.has("content-range");

      if (canStore) {
        await cache.put(request, response.clone());
      }

      return response;
    }),
  );
});
