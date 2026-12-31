import type { Bloom } from "./blooms";
import { sensitiveStory } from "./lumi-intelligence.ts";

export type GuideSource = { title: string; url: string; source: string };
type FeedStatus = "loading" | "live" | "demo";
export type GuideResponse = { text: string; sources: GuideSource[] };

const normalize = (text: string) => text.toLowerCase().replace(/[’‘]/g, "'").trim();
const summaryRequest =
  /^(summari[sz]e|show|list) (the |today'?s )?(updates|news|blooms|headlines)[.!?]?$/;
const exploreRequest =
  /^(what should i explore next|recommend (a |some )?(bloom|blooms|topic|topics)|suggest (a |some )?(bloom|blooms|topic|topics))[.!?]?$/;

function sourceOf(b: Bloom): GuideSource[] {
  if (!b.article) return [];
  try {
    const url = new URL(b.article.url);
    if (url.protocol !== "https:" || url.username || url.password) return [];
    return [{ title: b.article.title, url: url.href, source: b.article.source }];
  } catch {
    return [];
  }
}

/** Only narrow, explicit feed/navigation requests get a deterministic local answer.
 * No generated facts, no model call, no arbitrary-question fallback disguised as AI.
 */
export function localGuide(
  question: string,
  daily: Bloom[],
  ranked: Bloom[],
  readIds: string[],
  status: FeedStatus,
): GuideResponse | null {
  const q = normalize(question);
  const summary = summaryRequest.test(q);
  const explore = exploreRequest.test(q);
  if (!summary && !explore) return null;
  if (status === "loading")
    return {
      text: "Your Blooms are still loading. Open Today to check them in a moment.",
      sources: [],
    };
  const eligible = (b: Bloom) => !b.sensitive && !sensitiveStory(b.title + " " + b.short);
  const prefix =
    status === "demo"
      ? "Sample discoveries (not current news)"
      : "Recent provider headlines (check publication dates)";
  if (summary) {
    const visible = daily.filter(eligible).slice(0, 5);
    return {
      text:
        prefix +
        ":\n" +
        (visible.length
          ? visible
              .map(
                (b) =>
                  "• " + b.title + (b.article ? " — " + b.article.publishedAt.slice(0, 10) : ""),
              )
              .join("\n")
          : "Open Today to explore the available stories.") +
        (daily.some((b) => !eligible(b))
          ? "\nOther sensitive stories are available in Today."
          : ""),
      sources: visible.flatMap(sourceOf),
    };
  }
  const pool = [...daily, ...ranked].filter(eligible);
  const b = pool.find((item) => !readIds.includes(item.id)) ?? pool[0];
  if (!b) return { text: "Open Explore or Today to browse the available Blooms.", sources: [] };
  return {
    text:
      (status === "demo" ? "A sample discovery to explore: " : "A Bloom to explore next: ") +
      b.title +
      "\n" +
      b.why +
      "\nOpen the Bloom to read more.",
    sources: sourceOf(b),
  };
}

const stop = new Set(
  "a an the is are was were of to on and or i me my it this that do does did how why what when tell explain more about please simple simply words for in with can would could should".split(
    " ",
  ),
);
function terms(s: string) {
  return new Set(
    normalize(s)
      .match(/[\p{L}\p{N}]+/gu)
      ?.filter((w) => w.length >= 2 && !stop.has(w)) ?? [],
  );
}
function overlap(tokens: Set<string>, value: string) {
  const words = terms(value);
  return [...tokens].filter((w) => words.has(w)).length;
}
const follow =
  /^(why|how)[?!.]?\s*$|^(tell me (more|why)|explain (it|that|this)|go deeper|give (me )?(an |another )?example|and)\b|\b(it|that|this|they|them|those|the article|the report|the story)\b/i;
const currentFeed =
  /\b(today'?s? (news|updates|blooms|headlines)|recent (news|headlines)|latest (news|updates))\b/i;

/** Prioritize directly related trusted-article IDs, not all five unrelated daily cards.
 * On follow-ups retain previously cited source URLs when they still exist in available data.
 * The server still resolves every ID against its trusted evidence cache.
 */
export function selectChatBlooms(
  question: string,
  previousQuestion: string,
  previousSourceUrls: string[],
  daily: Bloom[],
  saved: Bloom[],
  limit = 4,
): Bloom[] {
  const tokens = terms(question);
  const followup = follow.test(question.trim()) && !!previousQuestion;
  const previous = followup ? terms(previousQuestion) : new Set<string>();
  const seen = new Set<string>();
  const available = [...daily, ...saved]
    .filter((b) => {
      if (!b.article || seen.has(b.article.id)) return false;
      seen.add(b.article.id);
      return true;
    })
    .slice(0, 80);
  const recent = new Set(daily.map((b) => b.id));
  return available
    .map((b, index) => {
      const title = b.title + " " + b.category;
      const score =
        overlap(tokens, title) * 5 +
        overlap(tokens, b.short) * 2 +
        (followup ? overlap(previous, title) * 3 + overlap(previous, b.short) : 0) +
        (followup && previousSourceUrls.includes(b.article!.url) ? 12 : 0) +
        (currentFeed.test(question) && recent.has(b.id) ? 3 : 0);
      return { b, index, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((x) => x.b);
}
