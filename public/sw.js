// Lumora stores only the static offline notice and app icon in this cache.
// Never cache live news, AI responses, authentication, or personalized HTML.
const CACHE = "lumora-offline-v2";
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
      fetch(request).catch(
        async () => (await (await caches.open(CACHE)).match("/offline.html")) || Response.error(),
      ),
    );
  } else if (STATIC.includes(new URL(request.url).pathname)) {
    event.respondWith(
      caches
        .open(CACHE)
        .then((cache) => cache.match(request))
        .then((cached) => cached || fetch(request)),
    );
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

// Background push accepts only the known payload shape and device consent in IndexedDB.
// Claim a receipt before showing, so retries/duplicate messages cannot repeat the nudge.
async function claimBackgroundPush(device) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open("lumora-push-consent-v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("consent");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction("consent", "readwrite");
      const store = tx.objectStore("consent");
      const request = store.get("device");
      let claimed = false;
      request.onsuccess = () => {
        const value = request.result;
        const now = new Date();
        if (
          !value ||
          value.device !== device ||
          typeof value.expiresAt !== "number" ||
          value.expiresAt <= now.getTime()
        )
          return;
        let day;
        try {
          const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: value.zone,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).formatToParts(now);
          const part = (k) => parts.find((p) => p.type === k)?.value;
          day = part("year") + "-" + part("month") + "-" + part("day");
        } catch {
          return;
        }
        if (
          value.lastDay === day ||
          (typeof value.lastAt === "number" && now.getTime() - value.lastAt < 18 * 3600_000)
        )
          return;
        store.put({ ...value, lastDay: day, lastAt: now.getTime() }, "device");
        claimed = true;
      };
      tx.oncomplete = () => resolve(claimed);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const payload = event.data?.json();
        if (
          !payload ||
          payload.version !== 1 ||
          payload.kind !== "daily-bloom" ||
          typeof payload.device !== "string" ||
          !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(payload.device)
        )
          return;
        if (!(await claimBackgroundPush(payload.device))) return;
        await self.registration.showNotification("Lumi • Daily Bloom", {
          body: "Your little corner of knowledge is waiting for you.",
          icon: "/icons/lumi-192.png",
          badge: "/icons/lumi-192.png",
          tag: "lumora-daily-bloom",
          data: { lumoraReminder: true },
          silent: true,
        });
      } catch {
        /* Fail closed on malformed messages or unavailable consent. */
      }
    })(),
  );
});
