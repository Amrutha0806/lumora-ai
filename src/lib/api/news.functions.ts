import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { supportedLanguage } from "../lumi-intelligence";
import { pilotNews } from "./pilot.server";
export const fetchDailyNews = createServerFn({ method: "POST" })
  .validator(
    z
      .object({
        language: supportedLanguage,
        region: z
          .string()
          .trim()
          .max(80)
          .regex(/^[\p{L}\p{M}\p{N}\s,.-]*$/u)
          .optional(),
      })
      .strict(),
  )
  .handler(({ data }) => pilotNews(data));
