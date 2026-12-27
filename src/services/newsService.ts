import { providerLanguage } from "../lib/provider-policy";
import { fetchDailyNews } from "../lib/api/news.functions";

export function getTodayNews(options: { language: string; region?: string }) {
  return fetchDailyNews({
    data: {
      language: providerLanguage(options.language),
      region: options.region?.replace(/[^\p{L}\p{N}\s,.-]/gu, "").slice(0, 80),
    },
  });
}
