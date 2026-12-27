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

export function rankBlooms(blooms: Bloom[], interests: Record<string, number>) {
  return [...blooms].sort(
    (a, b) =>
      (interests[b.category.toLowerCase()] ?? 0) - (interests[a.category.toLowerCase()] ?? 0),
  );
}

// Five finite daily cards, preserve room for discovery outside a favorite topic.
export function dailyDeck(blooms: Bloom[], interests: Record<string, number>, limit = 5) {
  const ranked = rankBlooms(blooms, interests);
  const chosen: Bloom[] = [];
  const counts = new Map<string, number>();
  for (const bloom of ranked) {
    if (chosen.length >= limit) break;
    const n = counts.get(bloom.category) ?? 0;
    if (n >= 2) continue;
    chosen.push(bloom);
    counts.set(bloom.category, n + 1);
  }
  for (const bloom of ranked) {
    if (chosen.length >= limit) break;
    if (!chosen.some((b) => b.id === bloom.id)) chosen.push(bloom);
  }
  return chosen;
}
