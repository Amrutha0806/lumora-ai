import test from "node:test";
import assert from "node:assert/strict";
import { localGuide, selectChatBlooms } from "../src/lib/lumi-guide.ts";
import { providerWaitSeconds } from "../src/lib/gemini-backoff.ts";
import { createBloomFromNews } from "../src/services/aiService.ts";
import { rankBlooms, dailyDeck } from "../src/lib/news-ranking.ts";
import { generateChatServer } from "../src/lib/api/gemini.server.ts";

const now = Date.parse("2026-12-31T10:00:00Z");
function bloom(id, title, category, source = "Test", ageHours = 0) {
  return createBloomFromNews({
    id: "news:https://example.com/" + id,
    url: "https://example.com/" + id,
    title,
    category,
    source,
    description: title + " — reported information.",
    publishedAt: new Date(now - ageHours * 3600_000).toISOString(),
  });
}
const orbit = bloom("telescope", "Telescope observes planet orbit", "science");
const ai = bloom("model", "Compact AI model released", "ai", "Other");
const career = bloom("skills", "New career skills course", "career");

test("explicit local summary and recommendation include only available dated sources", () => {
  const feed = [orbit, ai, career];
  let answer = localGuide("Summarize today's updates", feed, feed, [], "live");
  assert.match(answer.text, /Recent provider headlines/);
  assert.match(answer.text, /2026-12-31/);
  assert.equal(answer.sources.length, 3);
  answer = localGuide("What should I explore next?", feed, feed, [orbit.id], "live");
  assert.match(answer.text, /Compact AI model/);
  assert.equal(answer.sources[0].url, ai.article.url);
  assert.equal(localGuide("How does a telescope work?", feed, feed, [], "live"), null);
  assert.match(localGuide("Summarize today’s updates", [], [], [], "loading").text, /loading/);
  assert.match(
    localGuide("Summarize today's updates", feed, feed, [], "demo").text,
    /not current news/,
  );
});

test("irrelevant articles omitted, relevant title matched and follow-up preserves source", () => {
  const feed = [career, ai, orbit];
  assert.deepEqual(
    selectChatBlooms("Explain planet orbit", "", [], feed, []).map((b) => b.id),
    [orbit.id],
  );
  assert.deepEqual(
    selectChatBlooms("Tell me more", "Explain planet orbit", [orbit.article.url], feed, []).map(
      (b) => b.id,
    ),
    [orbit.id],
  );
  assert.equal(
    selectChatBlooms(
      "How does a bicycle work?",
      "Explain planet orbit",
      [orbit.article.url],
      feed,
      [],
    ).length,
    0,
  );
  assert.equal(selectChatBlooms("Explain AI", "", [], [ai], [ai]).length, 1);
  assert.equal(selectChatBlooms("Summarize latest news", "", [], feed, []).length, 3);
});

test("freshness breaks ties; publisher and category diversity relax safely for small feeds", () => {
  const old = bloom("old", "Older study", "science", "Test", 48);
  assert.deepEqual(
    rankBlooms([old, orbit], {}, now).map((b) => b.id),
    [orbit.id, old.id],
  );
  const list = [
    ai,
    orbit,
    career,
    bloom("business", "Business report", "business", "Third"),
    bloom("another", "Another science report", "science", "Test"),
    bloom("tech", "New technology report", "technology", "Fourth"),
  ];
  const deck = dailyDeck(list, { ai: 100 }, 5, now);
  assert.equal(deck[0].id, ai.id);
  assert.equal(deck.length, 5);
  assert.ok(deck.filter((b) => b.article.source === "Test").length <= 2);
  assert.equal(dailyDeck([ai, ai, orbit], {}, 5, now).length, 2);
});

test("provider backoff uses bounded Retry-After and safe defaults", () => {
  assert.equal(providerWaitSeconds(429, null, now), 60);
  assert.equal(providerWaitSeconds(503, "12", now), 30);
  assert.equal(providerWaitSeconds(503, "120", now), 120);
  assert.equal(providerWaitSeconds(503, new Date(now + 90_000).toUTCString(), now), 90);
  assert.equal(providerWaitSeconds(429, "garbage", now), 60);
});

test("503 cooldown does not reserve quota or query provider again during cooldown", async (t) => {
  const old = { model: process.env.GEMINI_MODEL, key: process.env.GEMINI_API_KEY };
  t.after(() => {
    if (old.model === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = old.model;
    if (old.key === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = old.key;
  });
  process.env.GEMINI_MODEL = "mock-phase9-model";
  process.env.GEMINI_API_KEY = "mock-key";
  const fetchMock = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response("busy", {
        status: 503,
        headers: { "Retry-After": "45" },
      }),
  );
  let reservations = 0;
  const reserve = async () => {
    reservations++;
    return true;
  };
  const request = {
    messages: [{ role: "user", text: "Explain gravity" }],
    stories: [],
    style: "classic",
    language: "English",
    interests: [],
    savedTopics: [],
    perspective: false,
  };
  const first = await generateChatServer(request, reserve);
  assert.equal(first.diagnostic, "GEMINI_HTTP_503");
  assert.equal(first.retryAfterSeconds, 45);
  const second = await generateChatServer(request, reserve);
  assert.equal(second.diagnostic, "GEMINI_HTTP_503");
  assert.ok(second.retryAfterSeconds > 0 && second.retryAfterSeconds <= 45);
  assert.equal(reservations, 1);
  assert.equal(fetchMock.mock.callCount(), 1);
});
