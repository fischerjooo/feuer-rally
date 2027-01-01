// The build prepends a cache name and a file-to-integrity map.
// Use normal waiting-worker semantics so a running stage never reloads.
self.addEventListener("install", (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(version);
      await cache.addAll(
        Object.entries(files).map(
          ([path, integrity]) =>
            new Request(new URL(path, self.registration.scope), {
              cache: "reload",
              integrity,
            }),
        ),
      );
    })(),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("feuer-kesselpass-") && name !== version)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  url.search = "";
  url.hash = ""; // Stage picker and benchmark return fragments share the cached shell.
  const base = self.registration.scope;
  if (event.request.method !== "GET" || !url.href.startsWith(base)) return;
  const path = url.href.slice(base.length) || "index.html";
  if (!Object.hasOwn(files, path)) return;
  event.respondWith(
    caches
      .open(version)
      .then((cache) => cache.match(base + path))
      .then((hit) => hit || fetch(event.request)),
  );
});
self.addEventListener("message", (event) => {
  if (event.data === "version") event.ports[0]?.postMessage(release);
  if (event.data === "apply") event.waitUntil(self.skipWaiting());
});
