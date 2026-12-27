import test from "node:test";
import assert from "node:assert/strict";
import { TODAY_BLOOMS } from "../src/lib/blooms.ts";
import {
  EMPTY_INTERESTS,
  recordOpen,
  recordRead,
  rollDay,
  toggleSaved,
} from "../src/lib/learning-progress.ts";
import { classifyNews, dailyDeck, deduplicateNews } from "../src/lib/news-ranking.ts";
import { createBloomFromNews } from "../src/services/aiService.ts";
import { DeepBloomSchema, fallbackDeep } from "../src/lib/deep-bloom.ts";
import { generateDeepBloomServer } from "../src/lib/api/gemini.server.ts";
import { getNews } from "../src/lib/api/news.server.ts";

const today = "2026-12-27";
const b = TODAY_BLOOMS[0];
function state() {
  return {
    interests: { ...EMPTY_INTERESTS },
    savedBlooms: [],
    savedDetails: {},
    openedIds: [],
    readIds: [],
    completedToday: 0,
    streak: 0,
    activityDate: today,
  };
}
const article = (id, title = "AI model announced", category = "ai") => ({
  id,
  title,
  category,
  description: "Reported facts.",
  source: "Test publisher",
  url: "https://example.com/" + id,
  publishedAt: today,
});

test("opening and reading count once per day; save and unsave reverse score", () => {
  let p = recordOpen(state(), b, today);
  assert.equal(p.interests.ai, 1);
  assert.equal(recordOpen(p, b, today), p);
  p = recordRead(p, b, today);
  assert.equal(p.interests.ai, 4);
  assert.equal(p.completedToday, 1);
  assert.equal(recordRead(p, b, today), p);
  assert.equal(p.streak, 1);
  p = toggleSaved(p, b);
  assert.equal(p.interests.ai, 14);
  assert.deepEqual(p.savedDetails[b.id], b);
  p = toggleSaved(p, b);
  assert.equal(p.interests.ai, 4);
  assert.deepEqual(p.savedBlooms, []);
  assert.deepEqual(p.savedDetails, {});
});
test("day rollover preserves saves and interest, resets daily counters, checks streak", () => {
  let p = toggleSaved(recordRead(state(), b, today), b);
  p = rollDay(p, "2026-12-28");
  assert.equal(p.streak, 1);
  assert.equal(p.completedToday, 0);
  assert.equal(p.interests.ai, 13);
  assert.deepEqual(p.savedDetails[b.id], b);
  p = recordRead(p, b, "2026-12-28");
  assert.equal(p.streak, 2);
  assert.equal(rollDay(p, "2026-12-30").streak, 0);
});
test("ranking prioritizes interest while preserving topic diversity", () => {
  const blooms = [
    ...Array.from({ length: 4 }, (_, i) => createBloomFromNews(article("ai" + i))),
    ...["science", "world", "local"].map((c) => createBloomFromNews(article(c, c, c))),
  ];
  const deck = dailyDeck(blooms, { ai: 100 });
  assert.equal(deck.length, 5);
  assert.equal(deck[0].category, "AI");
  assert.equal(deck.filter((x) => x.category === "AI").length, 2);
  assert.equal(new Set(deck.map((x) => x.id)).size, 5);
});
test("classification and near duplicate headlines", () => {
  assert.equal(classifyNews("OpenAI announces a new model"), "ai");
  assert.equal(classifyNews("Scientists study astronomy"), "science");
  assert.equal(classifyNews("International election results"), "world");
  const items = [
    article("a", "New telescope detects distant planet today"),
    article("b", "New telescope detects distant planet today!"),
    article("c", "A different headline"),
  ];
  assert.equal(deduplicateNews(items).length, 2);
});
test("deep schema rejects incomplete AI output and source-only fallback is explicit", () => {
  assert.equal(DeepBloomSchema.safeParse({ what: "test" }).success, false);
  const bloom = createBloomFromNews(article("live", "AI launch"));
  assert.equal(fallbackDeep(bloom).what, "Reported facts.");
  assert.match(fallbackDeep(bloom).bigger, /unavailable/);
});
test("Gemini adapter handles missing key, valid mock, malformed response and opt-out", async (t) => {
  const prior = process.env.GEMINI_API_KEY;
  t.after(() => {
    if (prior === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prior;
  });
  const request = {
    title: "A test article",
    description: "Reported facts",
    source: "Test",
    category: "AI",
    style: "classic",
    language: "English",
    interests: ["ai"],
    perspective: false,
    sensitive: false,
  };
  delete process.env.GEMINI_API_KEY;
  assert.deepEqual(await generateDeepBloomServer(request), {
    status: "fallback",
    reason: "not-configured",
  });
  process.env.GEMINI_API_KEY = "mock-secret";
  const payload = {
    what: "Fact",
    why: "Context",
    bigger: "Background",
    career: "Relevance",
    insight: "Insight",
    reflection: "Question?",
    perspective: "Not requested",
  };
  const mock = t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(opts.headers["x-goog-api-key"], "mock-secret");
    assert.ok(!String(url).includes("mock-secret"));
    return new Response(
      JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }),
    );
  });
  const output = await generateDeepBloomServer(request);
  assert.equal(output.status, "ai");
  assert.equal(output.deep.what, "Fact");
  assert.equal(output.deep.perspective, undefined);
  await generateDeepBloomServer(request);
  assert.equal(mock.mock.callCount(), 1);
  mock.mock.mockImplementation(
    async () =>
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "invalid" }] } }] })),
  );
  assert.deepEqual(await generateDeepBloomServer({ ...request, title: "different" }), {
    status: "fallback",
    reason: "unavailable",
  });
});
test("GNews adapter normalizes URLs, deduplicates feed overlap, and caches responses", async (t) => {
  const prior = process.env.GNEWS_API_KEY;
  t.after(() => {
    if (prior === undefined) delete process.env.GNEWS_API_KEY;
    else process.env.GNEWS_API_KEY = prior;
  });
  process.env.GNEWS_API_KEY = "mock-news";
  const mock = t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url.searchParams.get("apikey"), "mock-news");
    return new Response(
      JSON.stringify({
        articles: [
          {
            title: "New telescope detects planet",
            description: "Research",
            url: "https://example.com/story?utm_source=test",
            publishedAt: today,
            source: { name: "Test publisher" },
          },
          { title: "Broken article" },
        ],
      }),
    );
  });
  const result = await getNews({ language: "English", region: "Test City" });
  assert.equal(result.length, 1);
  assert.equal(result[0].url, "https://example.com/story");
  assert.equal(mock.mock.callCount(), 4);
  await getNews({ language: "English", region: "Test City" });
  assert.equal(mock.mock.callCount(), 4);
});
