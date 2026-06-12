import type { NewsArticle } from "./news";

export interface Bloom {
  id: string;

  article: NewsArticle;

  lumiSpark: string;

  whyPicked: string;

  deepBloom: {
    whatHappened: string;
    whyItMatters: string;
    biggerPicture: string;
    personalInsight: string;
  };

  saved: boolean;
}