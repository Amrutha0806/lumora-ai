import type { NewsArticle } from "../types/news";
import type { Bloom } from "../lib/blooms";

function formatCategory(category: string) {
  switch (category) {
    case "ai":
      return "AI";

    case "technology":
      return "Technology";

    case "science":
      return "Science";

    case "business":
      return "Business";

    case "career":
      return "Career";

    default:
      return "World";
  }
}
function createWhyPicked(
    category: string,
    interests?: Record<string, number>
) {
    if (!interests) {
        return "Lumi picked this because it may help you understand today's important news.";
    }

    const score = interests[category.toLowerCase()] ?? 0;

    if (score >= 12) {
        return `You've been exploring ${category} a lot lately, so I knew this would interest you.`;
    }

    if (score >= 5) {
        return `You've shown growing interest in ${category}, so I picked this for you.`;
    }

    return `This looked like a valuable discovery that might broaden your perspective.`;
}
export function createBloomFromNews(
  article: NewsArticle,
  interests?: Record<string, number>
): Bloom {

  const topInterest =
    interests &&
    Object.entries(interests).sort((a, b) => b[1] - a[1])[0]?.[0];

  return {
    id: article.id,

    category: formatCategory(article.category),

    title: article.title,

    short: article.description,
    
  why: createWhyPicked(article.category, interests),

  sensitive: false,

    emoji:
  article.category === "ai"
    ? "🧠"
    : article.category === "technology"
    ? "💻"
    : article.category === "science"
    ? "🔬"
    : article.category === "business"
    ? "📈"
    : article.category === "career"
    ? "🌱"
    : "🌎",

    explanations: {
      classic:
        article.description,

      fun:
        `Think of it like this ✨ ${article.description}`,

      deep:
        article.content ||
        article.description,

      professional:
        `Career insight: ${article.description}`,
    },

    deep: {

      what:
        article.description,

      why:
        "This matters because it connects to bigger changes happening around the world.",

      bigger:
        "This topic may influence future technology, society, and careers.",

      impact:
        "Lumi thinks this could be useful based on your interests.",

      sources: [
        article.source
      ],
    },
  };
}