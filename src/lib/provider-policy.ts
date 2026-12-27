import { z } from "zod";
import { DeepRequestSchema } from "./deep-bloom.ts";
import {
  supportedLanguage,
  ChatInputSchema,
  MemeRequestSchema,
  sensitiveStory,
} from "./lumi-intelligence.ts";
import type { NewsArticle } from "../types/news";

export const ArticleId = z.string().min(1).max(2048).startsWith("news:");
const httpUrl = z
  .string()
  .max(2043)
  .url()
  .refine((s) => {
    try {
      const u = new URL(s);
      return ["https:", "http:"].includes(u.protocol) && !u.username && !u.password;
    } catch {
      return false;
    }
  });
export const TrustedArticle = z
  .object({
    id: ArticleId,
    title: z.string().min(1).max(400),
    description: z.string().max(250),
    category: z.enum(["ai", "technology", "science", "world", "business", "career", "local"]),
    source: z.string().min(1).max(200),
    url: httpUrl,
    publishedAt: z.string().datetime({ offset: true }),
  })
  .refine((a) => a.id === "news:" + a.url);
export type Evidence = z.infer<typeof TrustedArticle>;

export function providerLanguage(value: string) {
  const result = supportedLanguage.safeParse(value);
  return result.success ? result.data : ("English" as const);
}
export const Topic = z.enum([
  "ai",
  "technology",
  "science",
  "world",
  "business",
  "career",
  "local",
]);
export const DeepInputSchema = DeepRequestSchema.pick({ style: true, perspective: true })
  .extend({ articleId: ArticleId, language: supportedLanguage, interests: z.array(Topic).max(5) })
  .strict();
export const MemeInputSchema = MemeRequestSchema.pick({})
  .extend({ articleId: ArticleId, language: supportedLanguage })
  .strict();
export type DeepInput = z.infer<typeof DeepInputSchema>;
export type MemeInput = z.infer<typeof MemeInputSchema>;

export const Fallback = { status: "fallback", reason: "unavailable" } as const;
export const Disabled = { status: "fallback", reason: "not-configured" } as const;
export type Provider = "gnews" | "gemini";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function cap(value: string | undefined, fallback: number, max: number): number {
  if (value === undefined || value === "") return fallback;
  if (!/^\d+$/.test(value)) return 0;
  return Math.min(Number(value), max);
}
export function pilotPolicy(env: Record<string, string | undefined>, provider: Provider) {
  const allowed = (env.LUMORA_PILOT_USER_IDS ?? "")
    .split(",")
    .map((v) => v.trim().toLowerCase())
    .filter((v) => uuid.test(v));
  const enabled =
    env.LUMORA_LIVE_PILOT === "1" &&
    allowed.length > 0 &&
    (provider === "gnews"
      ? env.LUMORA_GNEWS_PILOT === "1" && Boolean(env.GNEWS_API_KEY)
      : env.LUMORA_GEMINI_DEVELOPER_TEST === "1" &&
        Boolean(env.GEMINI_API_KEY) &&
        Boolean(env.GEMINI_MODEL));
  return {
    enabled,
    allowed,
    daily:
      provider === "gnews"
        ? cap(env.LUMORA_GNEWS_DAILY_MAX, 40, 60)
        : cap(env.LUMORA_GEMINI_DAILY_MAX, 10, 20),
    user:
      provider === "gnews"
        ? cap(env.LUMORA_GNEWS_USER_MAX, 12, 24)
        : cap(env.LUMORA_GEMINI_USER_MAX, 6, 10),
    minute:
      provider === "gnews"
        ? cap(env.LUMORA_GNEWS_MINUTE_MAX, 8, 12)
        : cap(env.LUMORA_GEMINI_MINUTE_MAX, 2, 3),
  };
}
export function isPilotAccount(policy: ReturnType<typeof pilotPolicy>, verifiedId: string | null) {
  return (
    policy.enabled &&
    !!verifiedId &&
    policy.allowed.includes(verifiedId.toLowerCase()) &&
    policy.daily > 0 &&
    policy.user > 0 &&
    policy.minute > 0
  );
}
export function toEvidence(article: NewsArticle, now = Date.now()): Evidence | null {
  const date = Date.parse(article.publishedAt);
  if (!Number.isFinite(date) || date > now + 5 * 60_000 || date < now - 7 * 86400_000) return null;
  // Never store full text, image/media URLs, or unvalidated article content.
  const value = TrustedArticle.safeParse({
    id: article.id,
    title: article.title.trim().slice(0, 400),
    description: article.description.trim().slice(0, 250),
    category: article.category,
    source: article.source.trim().slice(0, 200),
    url: article.url,
    publishedAt: new Date(date).toISOString(),
  });
  return value.success ? value.data : null;
}
export function deepEvidence(input: DeepInput, article: Evidence) {
  const sensitive = sensitiveStory(article.title + " " + article.description);
  return {
    title: article.title,
    description: article.description,
    source: article.source,
    category: article.category,
    style: sensitive ? ("classic" as const) : input.style,
    language: input.language,
    interests: input.interests,
    perspective: input.perspective,
    sensitive,
  };
}
export function memeEvidence(input: MemeInput, article: Evidence) {
  return {
    title: article.title,
    description: article.description,
    category: article.category,
    sensitive:
      sensitiveStory(article.title + " " + article.description) ||
      !["ai", "technology", "science"].includes(article.category),
    language: input.language,
  };
}
// Conservative check for common private identifiers; not a guarantee against all PII.
export function looksPrivate(text: string) {
  return /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}|(?:\+?\d[\s().-]*){9,}|https?:\/\/|\b(?:password|api[_ -]?key|secret[_ -]?key|otp|aadhaar|aadhar)\b/i.test(
    text,
  );
}
export function chatEvidence(
  input: z.infer<typeof ChatInputSchema>,
  articles: Evidence[],
  now = Date.now(),
) {
  if (!input.adultDeveloperConsent || input.messages.some((m) => looksPrivate(m.text))) return null;
  const map = new Map(articles.map((a) => [a.id, a]));
  const stories = input.stories.flatMap((s) => {
    const a = map.get(s.articleId);
    if (!a) return [];
    return [
      {
        ref: s.ref,
        title: a.title,
        description: a.description,
        source: a.source,
        date: a.publishedAt,
        category: a.category,
        scope:
          s.scope === "daily" && Date.parse(a.publishedAt) >= now - 36 * 3600_000
            ? ("daily" as const)
            : ("saved" as const),
      },
    ];
  });
  if (input.stories.length > 0 && stories.length === 0) return null;
  return {
    messages: input.messages,
    stories,
    style: input.style,
    language: input.language,
    interests: input.interests,
    savedTopics: input.savedTopics,
    purpose: input.purpose,
    perspective: input.perspective,
  };
}
