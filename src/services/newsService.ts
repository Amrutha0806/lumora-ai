import { isSampleRelease } from "../lib/release-channel";
import { providerLanguage } from "../lib/provider-policy";
import { fetchDailyNews } from "../lib/api/news.functions";

export function getTodayNews(options: { language: string; region?: string }) {
  if (isSampleRelease) return Promise.resolve([]);
  return fetchDailyNews({
    data: {
      language: providerLanguage(options.language),
      region: options.region?.replace(/[^\p{L}\p{M}\p{N}\s,.-]/gu, "").slice(0, 80),
    },
  });
}
