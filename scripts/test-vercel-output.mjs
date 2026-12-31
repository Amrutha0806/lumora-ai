// Verify the actual generated Vercel handler and PWA artifacts locally.
// This is not a claim that a public deployment or a physical installation works.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { toJSON, fromCrossJSON } from "seroval";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const channel = process.argv[2] ?? "demo";
assert.ok(["demo", "beta"].includes(channel));
const dir = resolve(".vercel/output");
const read = (p) => readFileSync(resolve(dir, p));
const config = JSON.parse(read("config.json"));
assert.equal(config.version, 3);
assert.ok(config.routes.some((r) => r.dest === "/__server"));
const functionDir = "functions/__server.func";
const runtime = JSON.parse(read(functionDir + "/.vc-config.json"));
assert.equal(runtime.runtime, "nodejs24.x");
const manifest = JSON.parse(read("static/manifest.webmanifest"));
assert.equal(manifest.display, "standalone");
assert.equal(manifest.start_url, "/");
for (const icon of manifest.icons) {
  const bytes = read("static" + icon.src);
  assert.equal(bytes.subarray(1, 4).toString(), "PNG");
}
assert.ok(read("static/sw.js").toString().includes('self.addEventListener("push"'));
assert.ok(read("static/offline.html").length);
console.log("PASS Vercel function routing, Node 24, manifest, icons and service worker assets");

const { default: handler } = await import(
  pathToFileURL(resolve(dir, functionDir, runtime.handler)).href
);
const origin = "https://lumora-preview.example";
const paths = [
  "/",
  "/today",
  "/explore",
  "/garden",
  "/lumi",
  "/me",
  "/bloom",
  "/onboarding",
  "/reset-password",
];
for (const path of paths) {
  const response = await handler.fetch(new Request(origin + path), {});
  const protectedRoute = channel === "beta" || path === "/reset-password";
  if (protectedRoute) {
    assert.ok([302, 303, 307, 308].includes(response.status), path + " " + response.status);
    assert.equal(new URL(response.headers.get("location"), origin).pathname, "/login");
  } else {
    assert.equal(response.status, 200, path);
    assert.match(await response.text(), /Lumora/i);
  }
  assert.match(response.headers.get("cache-control") ?? "", /no-store/, path);
  console.log("PASS", channel, path, response.status);
}
for (const path of ["/login", "/auth/callback", "/about"]) {
  const r = await handler.fetch(new Request(origin + path), {});
  assert.equal(r.status, 200, path);
  assert.match(r.headers.get("cache-control") ?? "", /no-store/, path);
  const body = await r.text();
  if (path === "/about") assert.match(body, /About &amp; privacy/);
  console.log("PASS", channel, path, r.status);
}
// Exercise the generated SSR server-function RPC, even if the runtime accidentally
// receives fake live switches. No real keys or network calls are involved.
Object.assign(process.env, {
  LUMORA_LIVE_PILOT: "1",
  LUMORA_GNEWS_PILOT: "1",
  LUMORA_GEMINI_DEVELOPER_TEST: "1",
  LUMORA_PILOT_USER_IDS: "11111111-1111-4111-8111-111111111111",
  SUPABASE_SERVER_SECRET: "sb_secret_fixture",
  GNEWS_API_KEY: "fixture",
  GEMINI_API_KEY: "fixture",
  GEMINI_MODEL: "fixture",
});
const ssr = resolve(dir, functionDir, "_ssr");
const files = readdirSync(ssr)
  .filter((x) => x.endsWith(".mjs"))
  .map((x) => readFileSync(resolve(ssr, x), "utf8"));
const server = files.find(
  (x) =>
    x.includes("fetchDailyNews_createServerFn_handler") &&
    x.includes("generateDeepBloom_createServerFn_handler"),
);
assert.ok(server, "Missing built server function map");
const articleId = "news:https://example.invalid/test";
const base = { style: "classic", language: "English", interests: ["science"], perspective: false };
const cases = [
  ["fetchDailyNews", { language: "English" }, []],
  ["generateDeepBloom", { ...base, articleId }, { status: "fallback", reason: "not-configured" }],
  [
    "generateMeme",
    { articleId, language: "English" },
    { status: "fallback", reason: "not-configured" },
  ],
  [
    "askLumi",
    {
      ...base,
      adultDeveloperConsent: true,
      messages: [{ role: "user", text: "What happened?" }],
      stories: [],
      savedTopics: [],
    },
    { status: "fallback", reason: "not-configured" },
  ],
];
for (const [name, data, expected] of cases) {
  const match = server.match(
    new RegExp(
      '["]?([a-f0-9]{64})["]?:\\s*\\{\\s*functionName:\\s*"' + name + '_createServerFn_handler"',
    ),
  );
  assert.ok(match, "Missing built RPC " + name);
  const r = await handler.fetch(
    new Request(new URL("/_serverFn/" + match[1], origin), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-tsr-serverFn": "true",
        Origin: origin,
        "Sec-Fetch-Site": "same-origin",
      },
      body: JSON.stringify(
        toJSON({ data, context: { authUser: { id: "11111111-1111-4111-8111-111111111111" } } }),
      ),
    }),
    {},
  );
  assert.equal(r.status, 200, name);
  assert.match(r.headers.get("cache-control") ?? "", /no-store/, name);
  const decoded = fromCrossJSON(await r.json(), { refs: new Map() });
  assert.deepEqual(decoded.result, expected, name);
  console.log("PASS", channel, name, "direct request returns safe fallback");
}
