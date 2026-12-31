import type { NewsArticle } from "../types/news";
import type { Bloom, BloomCategory } from "../lib/blooms";
import { sensitiveStory } from "../lib/lumi-intelligence.ts";

const categories: Record<NewsArticle["category"], BloomCategory> = {
  ai: "AI",
  technology: "Technology",
  science: "Science",
  world: "World",
  business: "Business",
  career: "Career",
  local: "Local",
};
const emojis: Record<NewsArticle["category"], string> = {
  ai: "🧠",
  technology: "💻",
  science: "🔬",
  business: "📈",
  career: "🌱",
  world: "🌎",
  local: "📍",
};
export function whyPicked(category: string, interests: Record<string, number> = {}) {
  const score = interests[category.toLowerCase()] ?? 0;
  if (score >= 12)
    return `You've been exploring ${category} lately, so this matches your interests.`;
  if (score >= 5) return `You've shown growing interest in ${category}, so I picked this for you.`;
  return "A chance to broaden your perspective and discover something new.";
}
export function createBloomFromNews(
  article: NewsArticle,
  interests?: Record<string, number>,
  goalScores?: Record<string, number>,
): Bloom {
  const category = categories[article.category];
  return {
    id: article.id,
    category,
    title: article.title,
    short: article.description,
    why:
      (interests?.[article.category] ?? 0) < 5 &&
      (goalScores?.[article.category] ?? 0) > (interests?.[article.category] ?? 0)
        ? "This topic connects to your selected learning goal."
        : whyPicked(category, interests),
    emoji: emojis[article.category],
    article,
    sensitive: sensitiveStory(article.title + " " + article.description),
    explanations: {
      classic: article.description,
      fun: article.description,
      deep: article.description,
      professional: article.description,
    },
    deep: {
      what: article.description,
      why: "The available headline and summary do not establish the broader significance.",
      bigger: "Open the original article for the context and supporting evidence.",
      impact:
        "Consider what this could mean for your own interests; the source may not establish that yet.",
      sources: [article.source],
    },
  };
}
