// Verify the actual generated Vercel handler and PWA artifacts locally.
// This is not a claim that a public deployment or a physical installation works.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { toJSON, fromCrossJSON } from "seroval";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const channel = process.argv[2] ?? "demo";
assert.ok(["demo", "beta", "pilot"].includes(channel));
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

// Never contact real services in this smoke test. The pilot uses synthetic Supabase
// settings from its documented fixture build and a controlled virtual Auth/REST/provider.
const approvedId = "11111111-1111-4111-8111-111111111111";
const unlistedId = "22222222-2222-4222-8222-222222222222";
const actor = {
  id: approvedId,
  email: "fixture@example.invalid",
  email_confirmed_at: "2026-12-30T00:00:00Z",
  is_anonymous: false,
  aud: "authenticated",
  role: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: "2026-12-30T00:00:00Z",
};
let authFixture = actor;
let outbound = 0;
let allowQuota = true;
let evidence = [];
const fixtureStory = {
  title: "A telescope observes a distant star",
  description: "The telescope recorded a spectrum of the star's light.",
  url: "https://example.invalid/test",
  publishedAt: new Date().toISOString(),
  source: { name: "Synthetic news fixture" },
};
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  const method = init?.method ?? (input instanceof Request ? input.method : "GET");
  const json = (data, status = 200) =>
    new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
  if (channel !== "pilot")
    throw Error("Unexpected outbound request from sample build: " + url.hostname);
  if (url.hostname === "test.supabase.co") {
    if (url.pathname === "/auth/v1/user") return json(authFixture);
    if (url.pathname === "/rest/v1/rpc/lumora_reserve_provider_calls") return json(allowQuota);
    if (url.pathname === "/rest/v1/rpc/lumora_lookup_evidence") return json(evidence);
    if (url.pathname === "/rest/v1/lumora_provider_feeds") {
      if (method === "GET") return json(null);
      if (method === "POST")
        evidence = JSON.parse(init.body).articles ?? JSON.parse(init.body)[0]?.articles ?? [];
      return new Response(null, { status: 204 });
    }
  }
  if (url.hostname === "gnews.io") {
    outbound++;
    return json({ articles: [fixtureStory] });
  }
  if (url.hostname === "generativelanguage.googleapis.com") {
    outbound++;
    const prompt = JSON.parse(init.body);
    const instruction = prompt.systemInstruction.parts[0].text;
    const payload = instruction.includes("tiny golden wisdom spirit")
      ? { reply: "The test story describes a telescope observing a star.", references: [1] }
      : instruction.includes("text meme")
        ? { kind: "meme", top: "A telescope observes a star", bottom: "Starlight has a spectrum." }
        : {
            what: "A telescope observed a star.",
            why: "A spectrum helps characterize light.",
            bigger: "More evidence is needed.",
            career: "Astronomy uses spectra.",
            insight: "Explore light.",
            reflection: "What is a spectrum?",
          };
    return json({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] });
  }
  throw Error("Unexpected fixture outbound request: " + url.hostname + url.pathname);
};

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
  const protectedRoute = channel !== "demo" || path === "/reset-password";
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
  if (path === "/login" && channel === "pilot") {
    assert.match(body, /Private developer pilot/);
    assert.doesNotMatch(body, /New here\? Create an account/);
  }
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

// Test the positive, signed-in route with a simulated auth server and database;
// no actual provider call, cookie, user identity, or API key is used.
if (channel === "pilot") {
  const session = {
    access_token: "fixture-access-token",
    refresh_token: "fixture-refresh-token",
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    user: actor,
  };
  const cookie =
    "sb-test-auth-token=base64-" + Buffer.from(JSON.stringify(session)).toString("base64url");
  async function rpc(name, data) {
    const match = server.match(
      new RegExp(
        '["]?([a-f0-9]{64})["]?:\\s*\\{\\s*functionName:\\s*"' + name + '_createServerFn_handler"',
      ),
    );
    assert.ok(match, name);
    const r = await handler.fetch(
      new Request(new URL("/_serverFn/" + match[1], origin), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-tsr-serverFn": "true",
          Origin: origin,
          "Sec-Fetch-Site": "same-origin",
          Cookie: cookie,
        },
        body: JSON.stringify(toJSON({ data })),
      }),
      {},
    );
    assert.equal(r.status, 200, name);
    return fromCrossJSON(await r.json(), { refs: new Map() }).result;
  }
  authFixture = { ...actor, id: unlistedId };
  assert.deepEqual(await rpc("fetchDailyNews", { language: "English" }), []);
  assert.equal(outbound, 0);
  authFixture = { ...actor, email_confirmed_at: null };
  assert.deepEqual(await rpc("fetchDailyNews", { language: "English" }), []);
  assert.equal(outbound, 0);
  authFixture = actor;
  const approvedResponse = await handler.fetch(
    new Request(origin + "/today", { headers: { Cookie: cookie } }),
    {},
  );
  assert.equal(approvedResponse.status, 200, "approved identity can enter");
  assert.match(approvedResponse.headers.get("cache-control") ?? "", /no-store/);
  const result = await rpc("fetchDailyNews", { language: "English" });
  assert.equal(result.length, 1, "mock news feed");
  assert.equal(result[0].title, fixtureStory.title);
  assert.equal(outbound, 3, "reserved news batch");
  const deep = await rpc("generateDeepBloom", { ...base, articleId });
  assert.equal(deep.status, "ai");
  const meme = await rpc("generateMeme", { articleId, language: "English" });
  assert.equal(meme.status, "ai");
  const chatInput = {
    ...base,
    adultDeveloperConsent: true,
    messages: [{ role: "user", text: "Explain the star discovery" }],
    stories: [{ articleId, ref: 1, scope: "daily" }],
    savedTopics: [],
  };
  const chat = await rpc("askLumi", chatInput);
  assert.equal(chat.status, "ai");
  assert.equal(chat.sources[0].url, fixtureStory.url);
  const beforeDenial = outbound;
  const blocked = await rpc("askLumi", { ...chatInput, adultDeveloperConsent: false });
  assert.equal(blocked.status, "fallback");
  allowQuota = false;
  const quota = await rpc("askLumi", chatInput);
  assert.equal(quota.status, "fallback");
  assert.equal(outbound, beforeDenial, "denied calls never leave app");
  console.log(
    "PASS pilot simulated approved login, news, Deep Bloom, meme, chat citations, unlisted/unconfirmed denial, no-consent and quota fallback",
  );
}
