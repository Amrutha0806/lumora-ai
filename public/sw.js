// Lumora stores only the static offline notice and app icon in this cache.
// Never cache live news, AI responses, authentication, or personalized HTML.
const CACHE = "lumora-offline-v1";
const STATIC = ["/offline.html", "/icons/lumi-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(STATIC)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("lumora-offline-") && key !== CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match("/offline.html")) || Response.error()),
    );
  } else if (STATIC.includes(new URL(request.url).pathname)) {
    event.respondWith(caches.match(request).then((cached) => cached || fetch(request)));
  }
});

// Only Lumora's own generic reminder notifications may open a fixed app route.
self.addEventListener("notificationclick", (event) => {
  if (!["lumora-daily-bloom", "lumora-reminder-test"].includes(event.notification.tag)) return;
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const existing = windows.find(
        (client) => new URL(client.url).origin === self.location.origin,
      );
      if (existing) {
        await existing.navigate("/today");
        return existing.focus();
      }
      return self.clients.openWindow("/today");
    })(),
  );
});
