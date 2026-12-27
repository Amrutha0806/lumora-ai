import { createServerFn } from "@tanstack/react-start";
import { DeepInputSchema, MemeInputSchema } from "../provider-policy";
import { ChatInputSchema } from "../lumi-intelligence";
import { pilotDeep, pilotChat, pilotMeme } from "./pilot.server";

// Every actual provider operation goes through independently verified auth,
// explicit developer pilot membership, trusted evidence, and shared quota reservations.
export const generateDeepBloom = createServerFn({ method: "POST" })
  .validator(DeepInputSchema)
  .handler(({ data }) => pilotDeep(data));
export const askLumi = createServerFn({ method: "POST" })
  .validator(ChatInputSchema)
  .handler(({ data }) => pilotChat(data));
export const generateMeme = createServerFn({ method: "POST" })
  .validator(MemeInputSchema)
  .handler(({ data }) => pilotMeme(data));
