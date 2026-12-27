// Against a *local production preview*, with fake provider keys and no auth cookies.
// Tests the actual TanStack RPC endpoints, not just page redirects.
import { readFileSync, readdirSync } from "node:fs";
import { toJSON, fromCrossJSON } from "seroval";
import assert from "node:assert/strict";
const origin = process.argv[2] ?? "http://127.0.0.1:5176";
const file = readdirSync("dist/server/assets").find((f) => /^server-.*\.js$/.test(f));
assert.ok(file, "Build the app first");
const server = readFileSync("dist/server/assets/" + file, "utf8");
const articleId = "news:https://example.invalid/test";
const forgedUser = "11111111-1111-4111-8111-111111111111";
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
    new RegExp('"([a-f0-9]{64})":\\s*\\{\\s*functionName: "' + name + '_createServerFn_handler"'),
  );
  assert.ok(match, "Missing server function " + name);
  const response = await fetch(new URL("/_serverFn/" + match[1], origin), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-tsr-serverFn": "true",
      Origin: origin,
      "Sec-Fetch-Site": "same-origin",
    },
    body: JSON.stringify(toJSON({ data, context: { authUser: { id: forgedUser } } })),
  });
  assert.equal(response.status, 200, name);
  assert.match(response.headers.get("cache-control") ?? "", /no-store/, name);
  const decoded = fromCrossJSON(await response.json(), { refs: new Map() });
  assert.deepEqual(decoded.result, expected, name);
  console.log("PASS", name, "anonymous direct request with forged context rejected");
}
