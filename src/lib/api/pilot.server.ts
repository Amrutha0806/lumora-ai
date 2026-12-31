import process from "node:process";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { accountConfigured, supabaseUrl } from "../supabase-config";
import { verifiedAuthUser } from "../supabase.server";
import { regionSearchTerms, type ChatInput } from "../lumi-intelligence";
import {
  pilotPolicy,
  isPilotAccount,
  TrustedArticle,
  toEvidence,
  deepEvidence,
  memeEvidence,
  chatEvidence,
  Disabled,
  Fallback,
  type Provider,
  type DeepInput,
  type MemeInput,
  type Evidence,
} from "../provider-policy";
import { getNews } from "./news.server";
import { generateDeepBloomServer, generateMemeServer, generateChatServer } from "./gemini.server";

type Pilot = NonNullable<Awaited<ReturnType<typeof authorize>>>;
async function authorize(provider: Provider) {
  // Compile-time release guard: even accidental runtime pilot configuration cannot enable calls.
  if (!["", "pilot"].includes(import.meta.env.VITE_LUMORA_RELEASE_CHANNEL ?? "")) return null;
  const policy = pilotPolicy(process.env, provider);
  const secret = process.env.SUPABASE_SERVER_SECRET;
  // No legacy JWTs, no VITE_ secret, and no public/default pilot user.
  if (!policy.enabled || !accountConfigured || !secret?.startsWith("sb_secret_")) return null;
  const user = await verifiedAuthUser(true);
  if (!isPilotAccount(policy, user?.id ?? null) || !user) return null;
  const db = createClient(supabaseUrl, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return {
    db,
    reserve: async (count: number) => {
      const { data, error } = await db.rpc("lumora_reserve_provider_calls", {
        p_provider: provider,
        p_actor: user.id,
        p_count: count,
        p_daily: policy.daily,
        p_user: policy.user,
        p_minute: policy.minute,
      });
      return !error && data === true;
    },
  };
}
const Feed = z.array(TrustedArticle).max(40);
async function hashCacheKey(language: string, region?: string) {
  const normalized = JSON.stringify([language, regionSearchTerms((region ?? "").toLowerCase())]);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return [...new Uint8Array(digest)].map((n) => n.toString(16).padStart(2, "0")).join("");
}

export async function pilotNews(data: { language: string; region?: string }) {
  try {
    const ctx = await authorize("gnews");
    if (!ctx) return [];
    const cacheKey = await hashCacheKey(data.language, data.region);
    const now = new Date();
    // Require readable durable state before ever fetching. Reuse within 4 hours across instances.
    const { data: cached, error } = await ctx.db
      .from("lumora_provider_feeds")
      .select("articles")
      .eq("cache_key", cacheKey)
      .gt("fetched_at", new Date(now.getTime() - 4 * 3600_000).toISOString())
      .gt("expires_at", now.toISOString())
      .maybeSingle();
    if (error) return [];
    if (cached) {
      const parsed = Feed.safeParse(cached.articles);
      return parsed.success ? parsed.data : [];
    }
    const articles = (await getNews(data, ctx.reserve))
      .flatMap((a) => {
        const value = toEvidence(a);
        return value ? [value] : [];
      })
      .slice(0, 40);
    if (!articles.length) return [];
    const { error: pruneError } = await ctx.db
      .from("lumora_provider_feeds")
      .delete()
      .lt("expires_at", now.toISOString());
    if (pruneError) return [];
    const { error: writeError } = await ctx.db.from("lumora_provider_feeds").upsert(
      {
        cache_key: cacheKey,
        articles,
        fetched_at: now.toISOString(),
        expires_at: new Date(now.getTime() + 24 * 3600_000).toISOString(),
      },
      { onConflict: "cache_key" },
    );
    // Never return a newly retrieved feed without a trusted server-side evidence record.
    return writeError ? [] : articles;
  } catch {
    return [];
  }
}
async function findEvidence(ctx: Pilot, ids: string[]): Promise<Evidence[] | null> {
  if (!ids.length) return [];
  const { data, error } = await ctx.db.rpc("lumora_lookup_evidence", { p_ids: ids });
  if (error) return null;
  const parsed = Feed.safeParse(data);
  return parsed.success ? parsed.data.filter((a) => ids.includes(a.id)) : null;
}
export async function pilotDeep(input: DeepInput) {
  try {
    const ctx = await authorize("gemini");
    if (!ctx) return Disabled;
    const items = await findEvidence(ctx, [input.articleId]);
    const evidence = items?.find((a) => a.id === input.articleId);
    if (!evidence) return Fallback;
    return await generateDeepBloomServer(deepEvidence(input, evidence), ctx.reserve);
  } catch {
    return Fallback;
  }
}
export async function pilotMeme(input: MemeInput) {
  try {
    const ctx = await authorize("gemini");
    if (!ctx) return Disabled;
    const items = await findEvidence(ctx, [input.articleId]);
    const evidence = items?.find((a) => a.id === input.articleId);
    if (!evidence) return Fallback;
    return await generateMemeServer(memeEvidence(input, evidence), ctx.reserve);
  } catch {
    return Fallback;
  }
}
export async function pilotChat(input: ChatInput) {
  try {
    const ctx = await authorize("gemini");
    if (!ctx || !input.adultDeveloperConsent) return Disabled;
    const articles = await findEvidence(
      ctx,
      input.stories.map((s) => s.articleId),
    );
    if (!articles) return Fallback;
    const prompt = chatEvidence(input, articles);
    if (!prompt) return Fallback;
    const result = await generateChatServer(prompt, ctx.reserve);
    if (result.status !== "ai") return result;
    const sources = result.chat.references.flatMap((ref) => {
      const id = input.stories.find((s) => s.ref === ref)?.articleId;
      const a = articles.find((a) => a.id === id);
      return a ? [{ ref, title: a.title, source: a.source, url: a.url }] : [];
    });
    return { ...result, sources };
  } catch {
    return Fallback;
  }
}
