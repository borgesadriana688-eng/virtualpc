/* Virtual PC - service worker
   HTML sempre da rede (pra atualizar na hora), assets do cache (offline). */
const CACHE = "virtualpc-v3";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./wallpaper.jpg",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;

  const ehHTML = req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html");

  if (ehHTML) {
    // rede primeiro, cache só se estiver offline
    e.respondWith(
      fetch(req)
        .then((r) => {
          const copia = r.clone();
          caches.open(CACHE).then((c) => c.put(req, copia));
          return r;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match("./index.html")))
    );
    return;
  }

  // assets: cache primeiro, depois rede
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((r) => {
        const copia = r.clone();
        caches.open(CACHE).then((c) => c.put(req, copia));
        return r;
      });
    })
  );
});
