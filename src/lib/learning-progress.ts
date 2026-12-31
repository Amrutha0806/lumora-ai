import type { Bloom } from "./blooms";

export type InterestScores = Record<
  "ai" | "science" | "business" | "technology" | "career" | "world" | "local",
  number
>;
export const EMPTY_INTERESTS: InterestScores = {
  ai: 0,
  science: 0,
  business: 0,
  technology: 0,
  career: 0,
  world: 0,
  local: 0,
};

export interface LearningProgress {
  interests: InterestScores;
  savedBlooms: string[];
  savedDetails: Record<string, Bloom>;
  openedIds: string[];
  readIds: string[];
  activityDate?: string;
  completedToday: number;
  streak: number;
  lastBloomDate?: string;
}
export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}
export function rollDay<T extends LearningProgress>(p: T, today: string): T {
  if (p.activityDate === today) return p;
  const previous = new Date(today + "T12:00:00");
  previous.setDate(previous.getDate() - 1);
  const keepStreak = p.lastBloomDate === localDay(previous) || p.lastBloomDate === today;
  return {
    ...p,
    activityDate: today,
    openedIds: [],
    readIds: [],
    completedToday: 0,
    streak: keepStreak ? p.streak : 0,
  };
}
function score<T extends LearningProgress>(p: T, b: Bloom, delta: number): InterestScores {
  const k = b.category.toLowerCase() as keyof InterestScores;
  return { ...p.interests, [k]: Math.max(0, (p.interests[k] ?? 0) + delta) };
}
export function recordOpen<T extends LearningProgress>(state: T, bloom: Bloom, today: string): T {
  const p = rollDay(state, today);
  if (p.openedIds.includes(bloom.id)) return p;
  return { ...p, openedIds: [...p.openedIds, bloom.id], interests: score(p, bloom, 1) };
}
export function recordRead<T extends LearningProgress>(state: T, bloom: Bloom, today: string): T {
  const p = rollDay(state, today);
  if (p.readIds.includes(bloom.id)) return p;
  return {
    ...p,
    readIds: [...p.readIds, bloom.id],
    completedToday: p.completedToday + 1,
    interests: score(p, bloom, 3),
    lastBloomDate: today,
    streak: p.lastBloomDate === today ? p.streak : p.streak + 1,
  };
}
export function toggleSaved<T extends LearningProgress>(p: T, bloom: Bloom): T {
  const saved = p.savedBlooms.includes(bloom.id);
  const details = { ...p.savedDetails };
  if (saved) delete details[bloom.id];
  else details[bloom.id] = bloom;
  return {
    ...p,
    savedDetails: details,
    savedBlooms: saved
      ? p.savedBlooms.filter((id) => id !== bloom.id)
      : [...p.savedBlooms, bloom.id],
    interests: score(p, bloom, saved ? -10 : 10),
  };
}
