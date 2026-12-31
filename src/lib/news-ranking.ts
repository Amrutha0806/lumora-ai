import type { NewsArticle } from "../types/news";
import type { Bloom } from "./blooms";

export function classifyNews(text: string): NewsArticle["category"] {
  if (
    /\b(ai|artificial intelligence|openai|anthropic|claude|llm|language model|machine learning|gemini)\b/i.test(
      text,
    )
  )
    return "ai";
  if (/\b(jobs?|careers?|hiring|skills?|employment|workforce)\b/i.test(text)) return "career";
  if (
    /\b(markets?|business|stocks?|funding|earnings|investment|economy|startups?|revenue)\b/i.test(
      text,
    )
  )
    return "business";
  if (
    /\b(science|researchers?|science|climate|space|scientists?|astronomy|study|studies|discovery)\b/i.test(
      text,
    )
  )
    return "science";
  if (
    /\b(technology|tech|google|apple|software|data cent[er]+s?|cloud|chips?|semiconductors?|cybersecurity)\b/i.test(
      text,
    )
  )
    return "technology";
  return "world";
}
const normalized = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
export function deduplicateNews(articles: NewsArticle[]): NewsArticle[] {
  const seenUrls = new Set<string>();
  const seenTitles: string[] = [];
  return articles.filter((a) => {
    const title = normalized(a.title);
    const words = new Set(title.split(" ").filter((w) => w.length > 2));
    const similar = seenTitles.some((t) => {
      if (t === title) return true;
      const other = new Set(t.split(" ").filter((w) => w.length > 2));
      const shared = [...words].filter((w) => other.has(w)).length;
      return shared >= 4 && shared / new Set([...words, ...other]).size >= 0.78;
    });
    if (seenUrls.has(a.url) || similar) return false;
    seenUrls.add(a.url);
    seenTitles.push(title);
    return true;
  });
}

export function rankBlooms(blooms: Bloom[], interests: Record<string, number>, now = Date.now()) {
  const score = (b: Bloom) => {
    const raw = interests[b.category.toLowerCase()] ?? 0;
    // Diminishing engagement returns prevent one high lifetime score dominating forever.
    const interest = Math.log1p(Number.isFinite(raw) ? Math.max(0, raw) : 0) * 4;
    const published = Date.parse(b.article?.publishedAt ?? "");
    const hours = (now - published) / 3600_000;
    const freshness =
      Number.isFinite(hours) && hours >= -1 ? Math.max(0, 3 - Math.max(0, hours) / 16) : 0;
    return interest + freshness;
  };
  return blooms
    .map((b, index) => ({ b, index, score: score(b) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((x) => x.b);
}

// Five finite daily cards. Prefer topic AND publisher variety, relaxing the source
// cap before the topic cap if the small feed cannot fill a diverse deck.
export function dailyDeck(
  blooms: Bloom[],
  interests: Record<string, number>,
  limit = 5,
  now = Date.now(),
) {
  const ranked = rankBlooms(blooms, interests, now);
  const chosen: Bloom[] = [];
  const ids = new Set<string>();
  const topics = new Map<string, number>();
  const sources = new Map<string, number>();
  const add = (topicCap: number, sourceCap: number) => {
    for (const b of ranked) {
      if (chosen.length >= limit) break;
      const source = b.article?.source.toLowerCase().trim();
      if (
        ids.has(b.id) ||
        (topics.get(b.category) ?? 0) >= topicCap ||
        (source && (sources.get(source) ?? 0) >= sourceCap)
      )
        continue;
      chosen.push(b);
      ids.add(b.id);
      topics.set(b.category, (topics.get(b.category) ?? 0) + 1);
      if (source) sources.set(source, (sources.get(source) ?? 0) + 1);
    }
  };
  add(2, 2);
  add(2, Infinity);
  add(Infinity, Infinity);
  return chosen;
}
