import { mockNews } from "../data/mockNews";
import type { NewsArticle } from "../types/news";


export async function getTodayNews(): Promise<NewsArticle[]> {

  // Later this becomes real API call

  return mockNews;

}