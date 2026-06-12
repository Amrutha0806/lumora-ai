import type { NewsArticle } from "../types/news";

export const mockNews: NewsArticle[] = [
  {
    id: "1",

    title: "Small AI models are quietly winning",

    description:
      "New compact AI models are becoming powerful enough to run directly on devices, improving speed and privacy.",

    category: "ai",

    source: "Lumora Demo News",

    url: "https://example.com",

    publishedAt: new Date().toISOString(),

    imageUrl: "",
  },

  {
    id: "2",

    title: "New discoveries are changing future technology",

    description:
      "Researchers continue exploring breakthroughs that could influence the next generation of innovation.",

    category: "science",

    source: "Lumora Demo News",

    url: "https://example.com",

    publishedAt: new Date().toISOString(),

    imageUrl: "",
  },

  {
    id: "3",

    title: "AI tools reshape future careers",

    description:
      "Companies are increasingly looking for people who understand how to collaborate with AI systems.",

    category: "career",

    source: "Lumora Demo News",

    url: "https://example.com",

    publishedAt: new Date().toISOString(),

    imageUrl: "",
  },
];