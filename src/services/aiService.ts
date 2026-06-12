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

export function createBloomFromNews(
  article: NewsArticle
): Bloom {

  return {
    id: article.id,

    category: formatCategory(article.category),

    title: article.title,

    short: article.description,

    why:
      "Lumi picked this because it matches your interests and helps you understand today's changes.",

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