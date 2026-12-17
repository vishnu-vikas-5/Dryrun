// Dryrun service worker: makes the app installable and usable offline.
// Pages and our own scripts: network first, falling back to cache.
// Hashed build files and pinned libraries (Pyodide, Monaco): cache first.
// Bump VERSION when a pinned library version changes.
const VERSION = "dryrun-v3";
const PRECACHE = ["/", "/algorithms", "/algorithms/sorting", "/algorithms/pathfinding", "/algorithms/backtracking", "/code"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isStatic = ["/_next/static/", "/vendor/pyodide/", "/vendor/monaco/", "/icons/"].some((p) => url.pathname.startsWith(p));
  const isOwnScript = url.pathname.startsWith("/workers/") || url.pathname === "/vendor/dryrun_tracer.py";

  if (isStatic) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode === "navigate" || isOwnScript) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: true }).then((hit) => hit || (req.mode === "navigate" ? caches.match("/") : Response.error())),
        ),
    );
  }
});
