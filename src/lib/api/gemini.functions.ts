import { createServerFn } from "@tanstack/react-start";
import { DeepRequestSchema } from "../deep-bloom";
import { ChatRequestSchema, MemeRequestSchema } from "../lumi-intelligence";
import { generateDeepBloomServer, generateChatServer, generateMemeServer } from "./gemini.server";

export const generateDeepBloom = createServerFn({ method: "POST" })
  .validator(DeepRequestSchema)
  .handler(({ data }) => generateDeepBloomServer(data));
export const askLumi = createServerFn({ method: "POST" })
  .validator(ChatRequestSchema)
  .handler(({ data }) => generateChatServer(data));
export const generateMeme = createServerFn({ method: "POST" })
  .validator(MemeRequestSchema)
  .handler(({ data }) => generateMemeServer(data));
