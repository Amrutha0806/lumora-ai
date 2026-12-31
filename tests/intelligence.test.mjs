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
    diagnostic: "GEMINI_INVALID_JSON",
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

test("story evidence distinguishes saved stories and daily discoveries; declared goal is separate from points", async () => {
  const { storyContext, recommendationScores, ChatRequestSchema } =
    await import("../src/lib/lumi-intelligence.ts");
  const articles = ["now", "saved"].map((id) => createBloomFromNews(article(id)));
  const stories = storyContext(articles, new Set(["now"]));
  assert.deepEqual(
    stories.map((s) => s.scope),
    ["daily", "saved"],
  );
  const p = { interests: { ...EMPTY_INTERESTS }, purpose: "career", careerField: "AI engineering" };
  const ranked = recommendationScores(p);
  assert.equal(ranked.ai, 5);
  assert.equal(ranked.career, 4);
  assert.deepEqual(p.interests, EMPTY_INTERESTS);
  assert.equal(ChatRequestSchema.safeParse({ messages: [] }).success, false);
});

test("region processing retains locality, not street address; city and state are search terms", async () => {
  const { localRegionFromResponse, regionSearchTerms } =
    await import("../src/lib/lumi-intelligence.ts");
  assert.equal(
    localRegionFromResponse({
      city: "Hyderabad",
      principalSubdivision: "Telangana",
      countryName: "India",
      street: "Private address",
    }),
    "Hyderabad, Telangana, India",
  );
  assert.deepEqual(regionSearchTerms("Hyderabad, Telangana, India"), ["Hyderabad", "Telangana"]);
  assert.deepEqual(regionSearchTerms("India"), ["India"]);
});

test("chat uses latest turn and supplied refs, does not cache history, and handles invalid responses", async (t) => {
  const { generateChatServer } = await import("../src/lib/api/gemini.server.ts");
  const previous = process.env.GEMINI_API_KEY;
  t.after(() => {
    if (previous === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  });
  process.env.GEMINI_API_KEY = "test";
  const input = {
    messages: [
      { role: "user", text: "What happened?" },
      { role: "assistant", text: "A model was announced." },
      { role: "user", text: "Tell me why." },
    ],
    stories: [
      {
        ref: 1,
        title: "A model",
        description: "Reported facts",
        source: "Test",
        date: today,
        category: "AI",
        scope: "daily",
      },
    ],
    style: "classic",
    language: "English",
    interests: ["ai"],
    perspective: false,
    savedTopics: [],
  };
  const mock = t.mock.method(globalThis, "fetch", async (_url, opts) => {
    const body = JSON.parse(opts.body);
    const sent = JSON.parse(body.contents[0].parts[0].text);
    assert.equal(sent.messages.at(-1).text, "Tell me why.");
    assert.match(sent.replyLength, /40–90 words/);
    assert.equal(sent.stories[0].ref, 1);
    assert.equal(sent.stories[0].description, "Reported facts");
    return new Response(
      JSON.stringify({
        candidates: [
          {
            content: {
              parts: [
                { text: JSON.stringify({ reply: "From the report.", references: [1, 2, 1] }) },
              ],
            },
          },
        ],
      }),
    );
  });
  assert.deepEqual(await generateChatServer(input), {
    status: "ai",
    chat: { reply: "From the report.", references: [1] },
  });
  await generateChatServer(input);
  assert.equal(mock.mock.callCount(), 2);
  mock.mock.mockImplementation(
    async () =>
      new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "invalid" }] } }] })),
  );
  assert.deepEqual(await generateChatServer(input), {
    status: "fallback",
    reason: "unavailable",
    diagnostic: "GEMINI_INVALID_JSON",
  });
});

test("meme safety avoids provider for sensitive stories; validates and caches original captions", async (t) => {
  const { generateMemeServer } = await import("../src/lib/api/gemini.server.ts");
  const previous = process.env.GEMINI_API_KEY;
  t.after(() => {
    if (previous === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previous;
  });
  process.env.GEMINI_API_KEY = "test";
  const input = {
    title: "New telescope photographs distant planet",
    description: "A new photograph was released.",
    category: "Science",
    language: "English",
    sensitive: false,
  };
  const mock = t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      kind: "meme",
                      top: "New telescope photo",
                      bottom: "Space just got a new portrait.",
                    }),
                  },
                ],
              },
            },
          ],
        }),
      ),
  );
  assert.deepEqual(await generateMemeServer({ ...input, title: "Fatal earthquake" }), {
    status: "ai",
    meme: { kind: "plain" },
  });
  assert.equal(mock.mock.callCount(), 0);
  const result = await generateMemeServer(input);
  assert.equal(result.status, "ai");
  assert.equal(result.meme.kind, "meme");
  await generateMemeServer(input);
  assert.equal(mock.mock.callCount(), 1);
  mock.mock.mockImplementation(
    async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify({ kind: "meme", top: "Missing bottom" }) }],
              },
            },
          ],
        }),
      ),
  );
  assert.deepEqual(await generateMemeServer({ ...input, title: "Different telescope" }), {
    status: "fallback",
    reason: "unavailable",
    diagnostic: "GEMINI_INVALID_SCHEMA",
  });
});

test("Helium uses minimal thinking and returns safe diagnostic codes without retries or sensitive details", async (t) => {
  const { generateChatServer } = await import("../src/lib/api/gemini.server.ts");
  const prior = { key: process.env.GEMINI_API_KEY, model: process.env.GEMINI_MODEL };
  t.after(() => {
    if (prior.key === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prior.key;
    if (prior.model === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = prior.model;
  });
  process.env.GEMINI_API_KEY = "mock-secret";
  process.env.GEMINI_MODEL = "gemini-helium";
  let now = Date.now();
  t.mock.method(Date, "now", () => now);
  const timeout = t.mock.method(AbortSignal, "timeout", (ms) => {
    assert.equal(ms, 60_000);
    return new AbortController().signal;
  });
  const input = {
    messages: [{ role: "user", text: "Explain orbits" }],
    stories: [],
    style: "classic",
    language: "English",
    interests: [],
    savedTopics: [],
    perspective: false,
  };
  const mock = t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.match(String(url), /gemini-helium:generateContent$/);
    assert.deepEqual(JSON.parse(opts.body).generationConfig.thinkingConfig, {
      thinkingLevel: "MINIMAL",
    });
    return Response.json({
      candidates: [
        {
          content: {
            parts: [
              { thought: true, text: "not included" },
              { text: JSON.stringify({ reply: "Orbit is continuous free fall.", references: [] }) },
            ],
          },
        },
      ],
    });
  });
  let reservations = 0;
  const reserve = async () => {
    reservations++;
    return true;
  };
  assert.equal((await generateChatServer(input, reserve)).status, "ai");
  assert.equal(reservations, 1);
  mock.mock.mockImplementation(async () => new Response("secret provider error", { status: 429 }));
  assert.deepEqual(await generateChatServer(input, reserve), {
    status: "fallback",
    reason: "limit",
    diagnostic: "GEMINI_HTTP_429",
    retryAfterSeconds: 60,
  });
  assert.equal((await generateChatServer(input, reserve)).retryAfterSeconds, 60);
  assert.equal(reservations, 2);
  assert.equal(mock.mock.callCount(), 2);
  now += 61_000;
  mock.mock.mockImplementation(async () =>
    Response.json({ candidates: [{ finishReason: "MAX_TOKENS" }] }),
  );
  assert.deepEqual(await generateChatServer(input, reserve), {
    status: "fallback",
    reason: "unavailable",
    diagnostic: "GEMINI_OUTPUT_LIMIT",
  });
  mock.mock.mockImplementation(async () => {
    throw new DOMException("sensitive details", "TimeoutError");
  });
  assert.deepEqual(await generateChatServer(input, reserve), {
    status: "fallback",
    reason: "unavailable",
    diagnostic: "GEMINI_TIMEOUT",
  });
  assert.equal(reservations, 4);
  assert.equal(mock.mock.callCount(), 4);
  mock.mock.mockImplementation(async () => ({
    ok: true,
    status: 200,
    json: async () => {
      throw new DOMException("body timeout", "AbortError");
    },
  }));
  assert.deepEqual(await generateChatServer(input, reserve), {
    status: "fallback",
    reason: "unavailable",
    diagnostic: "GEMINI_TIMEOUT",
  });
  assert.equal(mock.mock.callCount(), 5);
  assert.equal(timeout.mock.callCount(), 5);
  assert.deepEqual(await generateChatServer(input, async () => false), {
    status: "fallback",
    reason: "limit",
    diagnostic: "LUMORA_QUOTA",
  });
  assert.equal(mock.mock.callCount(), 5);
});

test("deep chat retains source evidence and asks for more detail only when useful", async (t) => {
  const { generateChatServer } = await import("../src/lib/api/gemini.server.ts");
  const prior = process.env.GEMINI_API_KEY;
  t.after(() => {
    if (prior === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prior;
  });
  process.env.GEMINI_API_KEY = "mock-key";
  const stories = [
    {
      ref: 1,
      title: "Example",
      description: "Evidence text",
      source: "Publisher",
      date: today,
      category: "Science",
      scope: "daily",
    },
  ];
  const mock = t.mock.method(globalThis, "fetch", async (_, opts) => {
    const sent = JSON.parse(JSON.parse(opts.body).contents[0].parts[0].text);
    assert.match(sent.replyLength, /180 words/);
    assert.deepEqual(sent.stories, stories);
    return Response.json({
      candidates: [
        {
          content: {
            parts: [{ text: JSON.stringify({ reply: "Explanation.", references: [1] }) }],
          },
        },
      ],
    });
  });
  const result = await generateChatServer({
    messages: [{ role: "user", text: "Explain this in detail." }],
    stories,
    style: "deep",
    language: "English",
    interests: [],
    savedTopics: [],
    perspective: false,
  });
  assert.equal(result.status, "ai");
  assert.deepEqual(result.chat.references, [1]);
  assert.equal(mock.mock.callCount(), 1);
});
