import { z } from "zod";
import type { Prefs } from "./lumora-store";

export const GUEST_STORAGE_KEY = "lumora.prefs.v1";
export function profileStorageKey(userId?: string) {
  return userId ? GUEST_STORAGE_KEY + ".account." + userId : GUEST_STORAGE_KEY;
}
const short = z.string().max(120);
const id = z.string().min(1).max(2048);
const body = z.string().max(8000);
const webUrl = z
  .string()
  .max(2048)
  .url()
  .refine((value) => /^https?:\/\//i.test(value));
const category = z.enum(["AI", "Technology", "World", "Business", "Science", "Career", "Local"]);
const article = z.object({
  id,
  title: body,
  description: body,
  content: body.optional(),
  category: z.enum(["ai", "technology", "world", "business", "science", "career", "local"]),
  source: body,
  url: webUrl,
  publishedAt: z.string().max(60),
  imageUrl: webUrl.optional(),
});
const bloom = z.object({
  id,
  article: article.optional(),
  category,
  title: body,
  short: body,
  why: body,
  sensitive: z.boolean().optional(),
  emoji: z.string().max(30),
  explanations: z.object({ classic: body, fun: body, deep: body, professional: body }),
  deep: z.object({
    what: body,
    why: body,
    bigger: body,
    impact: body,
    sources: z.array(body).max(12),
  }),
});
const points = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const PreferencesSchema = z.object({
  onboarded: z.boolean(),
  palette: z.enum(["sakura", "ocean", "cosmic", "nature"]),
  purpose: z.enum(["career", "world", "smarter", "build", "exploring"]).nullable(),
  careerField: short.optional(),
  careerHelp: short.optional(),
  learningStyle: z.enum(["classic", "fun", "deep", "professional"]),
  perspective: z.boolean(),
  primaryLanguage: short,
  comfortLanguage: short,
  location: z.enum(["auto", "manual", "global"]),
  locationLabel: short.optional(),
  notifyTime: z.enum(["morning", "afternoon", "night", "custom"]),
  customTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional(),
  interests: z.object({
    ai: points,
    technology: points,
    world: points,
    business: points,
    science: points,
    career: points,
    local: points,
  }),
  savedBlooms: z.array(id).max(1000),
  savedDetails: z.record(bloom).refine((value) => Object.keys(value).length <= 1000),
  openedIds: z.array(id).max(1000),
  readIds: z.array(id).max(1000),
  activityDate: day.optional(),
  completedToday: points,
  streak: points,
  lastBloomDate: day.optional(),
});
export const BackupSchema = z.object({ version: z.literal(1), prefs: PreferencesSchema });
export type Backup = z.infer<typeof BackupSchema>;
export const MAX_BACKUP_BYTES = 480 * 1024;
export function prepareBackup(prefs: Prefs): Backup {
  const data = BackupSchema.parse({ version: 1, prefs });
  if (new TextEncoder().encode(JSON.stringify(data)).length > MAX_BACKUP_BYTES)
    throw Error("Your backup is too large; remove a few saved stories and try again.");
  return data;
}
export function decodeBackup(value: unknown): Prefs {
  const data = BackupSchema.parse(value);
  if (new TextEncoder().encode(JSON.stringify(data)).length > MAX_BACKUP_BYTES)
    throw Error("This backup is too large.");
  return data.prefs;
}
