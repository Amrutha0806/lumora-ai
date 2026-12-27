import { fetchDailyNews } from "../lib/api/news.functions";

export function getTodayNews(options: { language: string; region?: string }) {
  return fetchDailyNews({ data: options });
}
