import test from "node:test";
import assert from "node:assert/strict";
import {
  pilotPolicy,
  isPilotAccount,
  toEvidence,
  deepEvidence,
  memeEvidence,
  DeepInputSchema,
  MemeInputSchema,
  chatEvidence,
  looksPrivate,
  TrustedArticle,
} from "../src/lib/provider-policy.ts";
import { ChatInputSchema } from "../src/lib/lumi-intelligence.ts";
import { getNews } from "../src/lib/api/news.server.ts";
import { generateDeepBloomServer } from "../src/lib/api/gemini.server.ts";
import { readFileSync } from "node:fs";

const id = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const now = Date.parse("2026-12-27T13:00:00Z");
const article = {
  id: "news:https://example.com/report",
  url: "https://example.com/report",
  title: "A telescope captures a planet",
  description: "Scientists released a photograph.",
  source: "Fictional test news",
  category: "science",
  publishedAt: "2026-12-27T01:00:00Z",
  content: "Full article text must not be retained",
  imageUrl: "https://example.com/photo.png",
};
const p = { style: "classic", language: "English", interests: ["science"], perspective: false };
test("all live providers disabled by default; require allowlisted verified account and independent switches", () => {
  assert.equal(isPilotAccount(pilotPolicy({}, "gnews"), id), false);
  const env = {
    LUMORA_LIVE_PILOT: "1",
    LUMORA_GNEWS_PILOT: "1",
    GNEWS_API_KEY: "mock",
    LUMORA_PILOT_USER_IDS: id,
  };
  let policy = pilotPolicy(env, "gnews");
  assert.equal(isPilotAccount(policy, null), false);
  assert.equal(isPilotAccount(policy, other), false);
  assert.equal(isPilotAccount(policy, id), true);
  assert.equal(pilotPolicy(env, "gemini").enabled, false);
  policy = pilotPolicy({ ...env, LUMORA_GNEWS_DAILY_MAX: "9999" }, "gnews");
  assert.equal(policy.daily, 60);
  assert.equal(
    isPilotAccount(pilotPolicy({ ...env, LUMORA_GNEWS_DAILY_MAX: "0" }, "gnews"), id),
    false,
  );
  assert.equal(
    isPilotAccount(pilotPolicy({ ...env, LUMORA_GNEWS_USER_MAX: "bad" }, "gnews"), id),
    false,
  );
});
test("evidence is bounded, dated, canonical, and strips full article text and images", () => {
  const e = toEvidence({ ...article, description: "x".repeat(1000) }, now);
  assert.equal(e.description.length, 250);
  assert.equal("content" in e, false);
  assert.equal("imageUrl" in e, false);
  assert.equal(toEvidence({ ...article, id: "news:https://wrong.example/" }, now), null);
  assert.equal(toEvidence({ ...article, publishedAt: "2025-01-01" }, now), null);
  assert.equal(TrustedArticle.safeParse({ ...e, url: "invalid" }).success, false);
});
test("client deep and meme contracts reject injected article text; server derives safety and facts", () => {
  const input = { ...p, articleId: article.id };
  assert.equal(DeepInputSchema.safeParse({ ...input, title: "Fake story" }).success, false);
  assert.equal(
    MemeInputSchema.safeParse({
      articleId: article.id,
      language: "English",
      description: "Fake evidence",
    }).success,
    false,
  );
  const trusted = toEvidence(article, now);
  assert.equal(deepEvidence(input, trusted).description, article.description);
  assert.equal(
    memeEvidence(
      { articleId: article.id, language: "English" },
      { ...trusted, title: "Fatal earthquake" },
    ).sensitive,
    true,
  );
  assert.equal(
    memeEvidence({ articleId: article.id, language: "English" }, { ...trusted, category: "world" })
      .sensitive,
    true,
  );
});
test("chat uses only canonical stories, requires adult developer opt-in and rejects common private identifiers", () => {
  const request = {
    ...p,
    adultDeveloperConsent: true,
    savedTopics: [],
    messages: [{ role: "user", text: "Explain the discovery" }],
    stories: [{ articleId: article.id, ref: 1, scope: "daily" }],
  };
  assert.equal(ChatInputSchema.safeParse(request).success, true);
  assert.equal(
    ChatInputSchema.safeParse({ ...request, careerFocus: "personal details" }).success,
    false,
  );
  assert.equal(
    ChatInputSchema.safeParse({
      ...request,
      stories: [{ ...request.stories[0], title: "Fabricated" }],
    }).success,
    false,
  );
  assert.equal(chatEvidence(request, [], now), null);
  assert.equal(
    chatEvidence({ ...request, adultDeveloperConsent: false }, [toEvidence(article, now)], now),
    null,
  );
  assert.equal(looksPrivate("my email is user@example.com"), true);
  assert.equal(
    chatEvidence(
      { ...request, messages: [{ role: "user", text: "password is abc" }] },
      [toEvidence(article, now)],
      now,
    ),
    null,
  );
  const prompt = chatEvidence(request, [toEvidence(article, now)], now);
  assert.equal(prompt.stories[0].title, article.title);
  assert.equal("adultDeveloperConsent" in prompt, false);
});
test("outbound news and AI adapters fail closed on shared quota denial, no network call", async (t) => {
  const before = [process.env.GNEWS_API_KEY, process.env.GEMINI_API_KEY];
  process.env.GNEWS_API_KEY = "mock";
  process.env.GEMINI_API_KEY = "mock";
  t.after(() => {
    for (const [i, k] of ["GNEWS_API_KEY", "GEMINI_API_KEY"].entries()) {
      if (before[i] === undefined) delete process.env[k];
      else process.env[k] = before[i];
    }
  });
  const mock = t.mock.method(globalThis, "fetch", async () => {
    throw Error("Unexpected provider call");
  });
  const counts = [];
  await assert.rejects(
    getNews({ language: "English", region: "Quota Test Region" }, async (n) => {
      counts.push(n);
      return false;
    }),
    /quota/i,
  );
  const response = await generateDeepBloomServer(
    {
      ...p,
      title: "Unique quota denied test",
      source: "Test",
      description: "Fact",
      category: "Science",
      sensitive: false,
    },
    async (n) => {
      counts.push(n);
      return false;
    },
  );
  assert.equal(response.status, "fallback");
  assert.deepEqual(counts, [4, 1]);
  assert.equal(mock.mock.callCount(), 0);
});
test("server-only ledger and evidence SQL includes restrictive RLS grants, atomic lock and rolling cap", () => {
  const sql = readFileSync(
    new URL("../supabase/migrations/20261227163905_lumora_provider_guard.sql", import.meta.url),
    "utf8",
  );
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, /interval '60 seconds'/);
  assert.match(sql, /America\/Los_Angeles/);
  for (const table of ["lumora_provider_usage", "lumora_provider_feeds"]) {
    assert.match(sql, new RegExp("alter table public\\." + table + " enable row level security"));
    assert.match(
      sql,
      new RegExp("revoke all on public\\." + table + " from public, anon, authenticated"),
    );
  }
  assert.match(sql, /f.expires_at > now\(\)/);
  assert.match(
    sql,
    /grant execute on function public.lumora_reserve_provider_calls.*to service_role/,
  );
});
