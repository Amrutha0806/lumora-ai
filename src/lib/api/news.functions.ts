import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getNews } from "./news.server";

export const fetchDailyNews = createServerFn({ method: "POST" })
  .validator(
    z.object({ language: z.string().max(40), region: z.string().trim().max(80).optional() }),
  )
  .handler(({ data }) => (import.meta.env.PROD ? [] : getNews(data)));
