import { createServerFn } from "@tanstack/react-start";
import { DeepRequestSchema } from "../deep-bloom";
import { ChatRequestSchema, MemeRequestSchema } from "../lumi-intelligence";
import { generateDeepBloomServer, generateChatServer, generateMemeServer } from "./gemini.server";

// Public production builds stay demo-only until authentication, trusted story
// retrieval and a shared quota guard are integrated. No environment override.
const blocked = { status: "fallback", reason: "not-configured" } as const;

export const generateDeepBloom = createServerFn({ method: "POST" })
  .validator(DeepRequestSchema)
  .handler(({ data }) => (import.meta.env.PROD ? blocked : generateDeepBloomServer(data)));
export const askLumi = createServerFn({ method: "POST" })
  .validator(ChatRequestSchema)
  .handler(({ data }) => (import.meta.env.PROD ? blocked : generateChatServer(data)));
export const generateMeme = createServerFn({ method: "POST" })
  .validator(MemeRequestSchema)
  .handler(({ data }) => (import.meta.env.PROD ? blocked : generateMemeServer(data)));
