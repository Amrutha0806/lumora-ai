import { z } from "zod";
import type { Bloom } from "./blooms";
import type { Prefs } from "./lumora-store";

export const supportedLanguage = z.enum([
  "English",
  "Telugu",
  "Hindi",
  "French",
  "Spanish",
  "German",
  "Japanese",
  "Portuguese",
  "Chinese",
  "Mandarin",
  "Arabic",
  "Russian",
  "Italian",
  "Dutch",
  "Greek",
  "Swedish",
  "Norwegian",
  "Romanian",
  "Ukrainian",
]);
const topic = z.enum(["ai", "technology", "science", "world", "business", "career", "local"]);
export const ChatInputSchema = z
  .object({
    messages: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          text: z.string().trim().min(1).max(900),
        }),
      )
      .min(1)
      .max(6),
    stories: z
      .array(
        z
          .object({
            articleId: z.string().min(1).max(2048).startsWith("news:"),
            ref: z.number().int().min(1).max(8),
            scope: z.enum(["daily", "saved"]),
          })
          .strict(),
      )
      .max(8),
    style: z.enum(["classic", "fun", "deep", "professional"]),
    language: supportedLanguage,
    interests: z.array(topic).max(5),
    savedTopics: z
      .array(z.enum(["AI", "Technology", "World", "Business", "Science", "Career", "Local"]))
      .max(5),
    purpose: z.enum(["career", "world", "smarter", "build", "exploring"]).optional(),
    perspective: z.boolean(),
    adultDeveloperConsent: z.boolean(),
  })
  .strict()
  .refine(
    (r) =>
      r.messages.at(-1)?.role === "user" &&
      new Set(r.stories.map((s) => s.ref)).size === r.stories.length &&
      new Set(r.stories.map((s) => s.articleId)).size === r.stories.length,
  );
export type ChatInput = z.infer<typeof ChatInputSchema>;

const story = z.object({
  ref: z.number().int().min(1).max(8),
  title: z.string().min(1).max(400),
  description: z.string().max(1600),
  source: z.string().max(200),
  date: z.string().max(30),
  scope: z.enum(["daily", "saved"]),
  category: z.string().max(40),
});
const personalization = {
  style: z.enum(["classic", "fun", "deep", "professional"]),
  language: z.string().min(1).max(40),
  interests: z.array(z.string().max(30)).max(5),
  career: z.string().max(120).optional(),
  careerFocus: z.string().max(120).optional(),
  purpose: z.string().max(30).optional(),
  perspective: z.boolean(),
};
export const ChatRequestSchema = z
  .object({
    ...personalization,
    messages: z
      .array(
        z.object({
          role: z.enum(["user", "assistant"]),
          text: z.string().trim().min(1).max(1800),
        }),
      )
      .min(1)
      .max(10),
    stories: z.array(story).max(8),
    savedTopics: z.array(z.string().max(40)).max(5),
  })
  .refine((r) => r.messages.at(-1)?.role === "user", { message: "A new user message is required" });
export const ChatResponseSchema = z.object({
  reply: z.string().trim().min(1).max(2400),
  references: z.array(z.number().int().min(1).max(8)).max(8),
});
export const MemeRequestSchema = z.object({
  title: z.string().min(1).max(400),
  description: z.string().max(1800),
  category: z.string().max(40),
  language: z.string().min(1).max(40),
  sensitive: z.boolean(),
});
export const MemeResponseSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("meme"),
    top: z.string().trim().min(1).max(160),
    bottom: z.string().trim().min(1).max(240),
  }),
  z.object({ kind: z.literal("plain") }),
]);
export type ChatRequest = z.infer<typeof ChatRequestSchema>;
export type ChatResponse = z.infer<typeof ChatResponseSchema>;
export type MemeRequest = z.infer<typeof MemeRequestSchema>;
export type MemeResponse = z.infer<typeof MemeResponseSchema>;
export type GeminiDiagnostic =
  | `GEMINI_HTTP_${number}`
  | "GEMINI_TIMEOUT"
  | "GEMINI_NETWORK"
  | "GEMINI_OUTPUT_LIMIT"
  | "GEMINI_OUTPUT_EMPTY"
  | "GEMINI_INVALID_JSON"
  | "GEMINI_INVALID_SCHEMA"
  | "LUMORA_QUOTA";
export type Unavailable = {
  status: "fallback";
  reason: "not-configured" | "unavailable" | "limit";
  diagnostic?: GeminiDiagnostic;
  retryAfterSeconds?: number;
};
export type ChatResult = { status: "ai"; chat: ChatResponse } | Unavailable;
export type MemeResult = { status: "ai"; meme: MemeResponse } | Unavailable;

// Conservative gate. Provider also independently evaluates sensitivity.
export function sensitiveStory(text: string) {
  return /\b(death\w*|dead|war|disaster|traged\w*|kill\w*|earthquake|injur\w*|attack\w*|abuse|victim\w*|violence|shoot\w*|flood\w*|fatal\w*|suicid\w*|assault\w*|terror\w*|crime|criminal|disease|cancer|outbreak|pandemic|layoff\w*|fired|poverty|famine|hostage\w*|missile\w*|bomb\w*|explosion|massacre|genocide|accident|hurricane|wildfire|election|protest\w*)\b/i.test(
    text,
  );
}

export function topInterests(scores: Record<string, number>) {
  return Object.entries(scores)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([k]) => topic.safeParse(k))
    .flatMap((result) => (result.success ? [result.data] : []));
}

// Declared goals gently seed recommendations without inventing Garden engagement.
export function recommendationScores(p: Pick<Prefs, "purpose" | "careerField" | "interests">) {
  const scores = { ...p.interests };
  if (p.purpose === "career") {
    scores.career += 4;
    const field = p.careerField?.toLowerCase() ?? "";
    if (/artificial intelligence|\bai\b|machine learning/.test(field)) scores.ai += 5;
    else if (/data|software|development|design/.test(field)) scores.technology += 5;
    else if (/finance|business|marketing/.test(field)) scores.business += 5;
    else if (/health|science/.test(field)) scores.science += 4;
  } else if (p.purpose === "world") {
    scores.world += 4;
    scores.local += 2;
  } else if (p.purpose === "build") {
    scores.technology += 4;
    scores.ai += 2;
  }
  return scores;
}
export function storyContext(blooms: Bloom[], dailyIds: Set<string>) {
  return blooms
    .filter((b) => !!b.article)
    .slice(0, 8)
    .map((b, i) => ({
      ref: i + 1,
      articleId: b.article!.id,
      scope: (dailyIds.has(b.id) ? "daily" : "saved") as "daily" | "saved",
    }));
}
export function localRegionFromResponse(value: unknown): string {
  const parsed = z
    .object({
      city: z.string().optional(),
      locality: z.string().optional(),
      principalSubdivision: z.string().optional(),
      countryName: z.string().optional(),
    })
    .safeParse(value);
  if (!parsed.success) return "";
  const p = parsed.data;
  const parts = [p.city || p.locality, p.principalSubdivision, p.countryName]
    .map((x) => x?.trim())
    .filter((x): x is string => !!x);
  return [...new Set(parts)].join(", ").slice(0, 80);
}
export function regionSearchTerms(region: string) {
  const clean = region
    .split(",")
    .map((x) => x.trim().replace(/[^\p{L}\p{M}\p{N}\s.-]/gu, ""))
    .filter(Boolean);
  // City and state are more specific than a country-only match.
  return [...new Set(clean)].slice(0, 2).filter((x) => x.length >= 2);
}
