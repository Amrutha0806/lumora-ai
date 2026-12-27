import { createServerFn } from "@tanstack/react-start";
import { DeepRequestSchema } from "../deep-bloom";
import { generateDeepBloomServer } from "./gemini.server";

export const generateDeepBloom = createServerFn({ method: "POST" })
  .validator(DeepRequestSchema)
  .handler(({ data }) => generateDeepBloomServer(data));
