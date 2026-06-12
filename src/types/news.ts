export interface NewsArticle {
  id: string;

  title: string;
  description: string;
  content?: string;

  category:
    | "ai"
    | "technology"
    | "science"
    | "world"
    | "business"
    | "career"
    | "local";

  source: string;
  url: string;

  publishedAt: string;

  imageUrl?: string;
}