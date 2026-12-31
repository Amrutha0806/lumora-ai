import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const read = (name) => readFileSync(new URL("../public/" + name, import.meta.url));

test("manifest uses standalone display and actual 192px and 512px Lumi icons", () => {
  const manifest = JSON.parse(read("manifest.webmanifest"));
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.prefer_related_applications, false);
  for (const size of [192, 512]) {
    const icon = manifest.icons.find((i) => i.sizes === size + "x" + size);
    assert.ok(icon);
    const png = read(icon.src.slice(1));
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
});

test("offline worker caches only allowlisted static files, not live news, user data or API requests", async () => {
  const events = new Map();
  let precached;
  let online = true;
  let networkCalls = [];
  const fallback = new Response("offline notice");
  const self = {
    location: { origin: "https://lumora.example" },
    addEventListener(name, handler) {
      events.set(name, handler);
    },
    clients: { claim: async () => {} },
  };
  const caches = {
    open: async () => ({
      addAll: async (files) => {
        precached = [...files];
      },
    }),
    match: async (request) => (request === "/offline.html" ? fallback : undefined),
    keys: async () => [],
    delete: async () => true,
  };
  vm.runInNewContext(read("sw.js").toString(), {
    self,
    caches,
    URL,
    Response,
    fetch: async (request) => {
      networkCalls.push(request.url);
      if (!online) throw Error("offline");
      return new Response("fresh page");
    },
  });
  let completion;
  events.get("install")({
    waitUntil: (promise) => {
      completion = promise;
    },
  });
  await completion;
  assert.deepEqual(precached, ["/offline.html", "/icons/lumi-192.png"]);
  const run = (path, method = "GET", mode = "cors", origin = self.location.origin) => {
    let result;
    events.get("fetch")({
      request: { url: origin + path, method, mode },
      respondWith: (promise) => {
        result = promise;
      },
    });
    return result;
  };
  assert.equal(run("/_server/news", "POST"), undefined);
  assert.equal(run("/_server/gemini"), undefined);
  assert.equal(run("/user/profile"), undefined);
  assert.equal(run("/today", "POST", "navigate"), undefined);
  assert.equal(run("/today", "GET", "navigate", "https://other.example"), undefined);
  assert.equal(await (await run("/today", "GET", "navigate")).text(), "fresh page");
  online = false;
  assert.equal(await (await run("/today", "GET", "navigate")).text(), "offline notice");
  assert.equal(networkCalls.length, 2);
});
