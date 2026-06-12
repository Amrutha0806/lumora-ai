import type { NewsArticle } from "../types/news";


export async function getTodayNews(): Promise<NewsArticle[]> {

  const apiKey = import.meta.env.VITE_GNEWS_API_KEY;


  const response = await fetch(
    `https://gnews.io/api/v4/top-headlines?category=general&lang=en&apikey=${apiKey}`
  );


  const data = await response.json();


  return data.articles.map(
    (article: any, index: number): NewsArticle => ({
      id: String(index),

      title: article.title,

      description:
        article.description || "No description available.",

      content: article.content,

      category: "world",

      source:
        article.source?.name || "Unknown",

      url:
        article.url,

      publishedAt:
        article.publishedAt,

      imageUrl:
        article.image,
    })
  );
}