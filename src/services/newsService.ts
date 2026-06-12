import type { NewsArticle } from "../types/news";


function detectCategory(title: string): NewsArticle["category"] {

  const text = title.toLowerCase();


  if (
    text.includes("ai") ||
    text.includes("artificial intelligence") ||
    text.includes("openai") ||
    text.includes("anthropic") ||
    text.includes("claude") ||
    text.includes("model")
  ) {
    return "ai";
  }


  if (
    text.includes("google") ||
    text.includes("apple") ||
    text.includes("software") ||
    text.includes("data center") ||
    text.includes("cloud") ||
    text.includes("chip")
  ) {
    return "technology";
  }


  if (
    text.includes("research") ||
    text.includes("study") ||
    text.includes("climate") ||
    text.includes("space") ||
    text.includes("scientist")
  ) {
    return "science";
  }


  if (
    text.includes("startup") ||
    text.includes("company") ||
    text.includes("funding") ||
    text.includes("market") ||
    text.includes("stock") ||
    text.includes("results") ||
    text.includes("investment")
  ) {
    return "business";
  }


  if (
    text.includes("job") ||
    text.includes("career") ||
    text.includes("skills") ||
    text.includes("hiring")
  ) {
    return "career";
  }


  return "world";
}



export async function getTodayNews(): Promise<NewsArticle[]> {

  const apiKey = import.meta.env.VITE_GNEWS_API_KEY;


 const response = await fetch(
  `https://gnews.io/api/v4/search?q=artificial intelligence OR technology OR science OR innovation OR startup OR climate OR research&lang=en&max=20&apikey=${apiKey}`
);


  const data = await response.json();


  const articles: NewsArticle[] =
    data.articles.map(
      (article: any, index: number) => ({

        id: String(index),

        title: article.title,

        description:
          article.description ||
          "No description available.",

        content: article.content,

        category:
          detectCategory(article.title),

        source:
          article.source?.name ||
          "Unknown",

        url:
          article.url,

        publishedAt:
          article.publishedAt,

        imageUrl:
          article.image,

      })
    );
    const blockedTopics = [
  "football",
  "soccer",
  "baseball",
  "match",
  "cup",
  "celebrity",
  "movie",
  "actor",
  "actress"
];


const meaningfulArticles = articles.filter(
  article =>
    !blockedTopics.some(
      word =>
        article.title
          .toLowerCase()
          .includes(word)
    )
);

  // remove repeated titles
  return meaningfulArticles.filter(
    (article, index, self) =>
      index ===
      self.findIndex(
        (a) => a.title === article.title
      )
  );
}