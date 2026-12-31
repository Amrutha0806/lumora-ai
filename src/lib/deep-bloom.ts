import { z } from "zod";
import type { Bloom } from "./blooms";

export const DeepBloomSchema = z.object({
  what: z.string().min(1).max(1800),
  why: z.string().min(1).max(1800),
  bigger: z.string().min(1).max(1800),
  career: z.string().min(1).max(1800),
  insight: z.string().min(1).max(1800),
  reflection: z.string().min(1).max(500),
  perspective: z.string().max(1800).optional(),
});
export type DeepBloom = z.infer<typeof DeepBloomSchema>;
export const DeepRequestSchema = z.object({
  title: z.string().min(1).max(400),
  description: z.string().max(3000),
  content: z.string().max(8000).optional(),
  source: z.string().max(200),
  category: z.string().max(40),
  style: z.enum(["classic", "fun", "deep", "professional"]),
  language: z.string().max(40),
  interests: z.array(z.string().max(30)).max(7),
  career: z.string().max(120).optional(),
  perspective: z.boolean(),
  sensitive: z.boolean(),
});
export type DeepRequest = z.infer<typeof DeepRequestSchema>;
export type DeepResult =
  | { status: "ai"; deep: DeepBloom }
  | { status: "fallback"; reason: "not-configured" | "unavailable" | "limit" };

export function fallbackDeep(b: Bloom): DeepBloom {
  if (!b.article)
    return {
      what: b.deep.what,
      why: b.deep.why,
      bigger: b.deep.bigger,
      career: b.deep.impact,
      insight: "This is a sample discovery, not verified current news.",
      reflection: "What would you want to research further about this topic?",
    };
  return {
    what: b.article.description,
    why: "The supplied news summary does not establish why this matters beyond the reported facts.",
    bigger: "Read the linked source for more context. The AI explanation is currently unavailable.",
    career: "No specific career or everyday impact can be established from the supplied summary.",
    insight: "You can save this topic and return when more context is available.",
    reflection: "What further evidence or context would help you understand this story?",
  };
}
