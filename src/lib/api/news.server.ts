import process from "node:process";
import { z } from "zod";
import type { NewsArticle } from "../../types/news";
import { classifyNews, deduplicateNews } from "../news-ranking.ts";
import { regionSearchTerms } from "../lumi-intelligence.ts";

const Article = z.object({
  title: z.string().min(1),
  description: z.string().nullable().optional(),
  content: z.string().nullable().optional(),
  url: z.string().url(),
  publishedAt: z.string(),
  image: z.string().nullable().optional(),
  source: z.object({ name: z.string() }),
});
const languages: Record<string, string> = {
  English: "en",
  Hindi: "hi",
  French: "fr",
  Spanish: "es",
  German: "de",
  Japanese: "ja",
  Portuguese: "pt",
  Chinese: "zh",
  Mandarin: "zh",
  Arabic: "ar",
  Russian: "ru",
  Italian: "it",
  Dutch: "nl",
  Greek: "el",
  Swedish: "sv",
  Norwegian: "no",
  Romanian: "ro",
  Ukrainian: "uk",
};
const cache = new Map<string, { expires: number; promise: Promise<NewsArticle[]> }>();
let day = "",
  requests = 0;

async function fetchFeed(params: Record<string, string>, local = false): Promise<NewsArticle[]> {
  const key = process.env.GNEWS_API_KEY;
  if (!key) throw new Error("News service is not configured");
  const today = new Date().toISOString().slice(0, 10);
  if (day !== today) {
    day = today;
    requests = 0;
  }
  if (requests >= 60) throw new Error("Daily news request limit reached");
  requests++;
  const { endpoint, ...query } = params;
  const url = new URL("https://gnews.io/api/v4/" + endpoint);
  for (const [k, v] of Object.entries({ ...query, max: "10", truncate: "content", apikey: key }))
    url.searchParams.set(k, v);
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error("News provider unavailable");
  const payload = z.object({ articles: z.array(z.unknown()) }).parse(await res.json());
  return payload.articles.flatMap((raw) => {
    const result = Article.safeParse(raw);
    if (!result.success) return [];
    const a = result.data;
    if (!/^https?:\/\//i.test(a.url)) return [];
    const sourceUrl = new URL(a.url);
    sourceUrl.hash = "";
    for (const k of [...sourceUrl.searchParams.keys()])
      if (/^(utm_|fbclid|gclid)/i.test(k)) sourceUrl.searchParams.delete(k);
    return [
      {
        id: "news:" + sourceUrl.href,
        title: a.title,
        description: (a.description || "Read the original article for details.").slice(0, 250),
        category: local ? "local" : classifyNews(a.title + " " + (a.description ?? "")),
        source: a.source.name,
        url: sourceUrl.href,
        publishedAt: a.publishedAt,
      },
    ];
  });
}

export async function getNews(
  { language, region }: { language: string; region?: string },
  reserve?: (count: number) => Promise<boolean>,
) {
  const lang = languages[language] ?? "en";
  const normalized = region
    ?.trim()
    .replace(/[^\p{L}\p{M}\p{N}\s,.-]/gu, "")
    .slice(0, 80);
  const terms = regionSearchTerms(normalized || "");
  const key = JSON.stringify([lang, terms]);
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.promise;
  const promise = (async () => {
    if (reserve && !(await reserve(terms.length ? 4 : 3)))
      throw Error("Shared news quota unavailable");
    const requests = [
      fetchFeed({
        endpoint: "search",
        q: '"artificial intelligence" OR "AI model" OR OpenAI OR Anthropic',
        lang,
      }),
      fetchFeed({ endpoint: "top-headlines", category: "general", lang }),
      fetchFeed({ endpoint: "top-headlines", category: "science", lang }),
    ];
    if (terms.length)
      requests.push(
        fetchFeed(
          { endpoint: "search", q: terms.map((t) => '"' + t + '"').join(" OR "), lang },
          true,
        ),
      );
    const results = await Promise.allSettled(requests);
    const matchingLocal = (a: NewsArticle) =>
      terms.some((term) =>
        (a.title + " " + a.description + " " + (a.content ?? ""))
          .toLocaleLowerCase()
          .includes(term.toLocaleLowerCase()),
      );
    const feeds = results.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
    const local = feeds.filter((a) => a.category === "local" && matchingLocal(a));
    // Prefer a verified regional match to its duplicate in general headlines.
    const articles = deduplicateNews([...local, ...feeds.filter((a) => a.category !== "local")]);
    if (!articles.length) throw new Error("No current news available");
    return articles;
  })();
  if (cache.size >= 30) cache.delete(cache.keys().next().value!);
  cache.set(key, { expires: Date.now() + 30 * 60 * 1000, promise });
  try {
    return await promise;
  } catch (e) {
    cache.delete(key);
    throw e;
  }
}
