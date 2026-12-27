import { getSupabaseBrowserClient } from "@/services/supabase";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export type Palette = "sakura" | "ocean" | "cosmic" | "nature";
export type Purpose = "career" | "world" | "smarter" | "build" | "exploring";
export type LearningStyle = "classic" | "fun" | "deep" | "professional";
export type NotifyTime = "morning" | "afternoon" | "night" | "custom";
export type LocationMode = "auto" | "manual" | "global";

export interface Prefs {
  onboarded: boolean;
  palette: Palette;
  purpose: Purpose | null;
  careerField?: string;
  careerHelp?: string;
  learningStyle: LearningStyle;
  perspective: boolean;
  primaryLanguage: string;
  comfortLanguage: string;
  location: LocationMode;
  locationLabel?: string;
  notifyTime: NotifyTime;
  customTime?: string;
  savedBlooms: string[];
  interests: {
  ai: number;
  science: number;
  business: number;
  world: number;
  technology: number;
  career: number;
};
  completedToday: number;
  streak: number;
  lastBloomDate?: string;
}

const DEFAULT_PREFS: Prefs = {
  onboarded: false,
  palette: "sakura",
  purpose: null,
  learningStyle: "classic",
  perspective: true,
  primaryLanguage: "English",
  comfortLanguage: "English",
  location: "global",
  notifyTime: "morning",
  savedBlooms: [],
  interests: {
  ai: 0,
  science: 0,
  business: 0,
  world: 0,
  technology: 0,
  career: 0,
},
  completedToday: 0,
  streak: 0,
};

const KEY = "lumora.prefs.v1";

type Ctx = {
  prefs: Prefs;
  update: (patch: Partial<Prefs>) => void;
  reset: () => void;
  syncError: boolean;
};

const StoreCtx = createContext<Ctx | null>(null);

function restorePrefs(value: unknown): Prefs {
  if (!value || typeof value !== "object" || Array.isArray(value)) return DEFAULT_PREFS;
  const parsed = value as Partial<Prefs>;
  return {
    ...DEFAULT_PREFS,
    ...parsed,
    savedBlooms: Array.isArray(parsed.savedBlooms) ? parsed.savedBlooms.filter(item => typeof item === "string") : [],
    interests: { ...DEFAULT_PREFS.interests, ...parsed.interests },
  };
}

export function LumoraProvider({ children, userId }: { children: ReactNode; userId?: string }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(!userId);
  const [syncError, setSyncError] = useState(false);
  const cloudReady = useRef(false);
  const lastSaved = useRef("");
  const queue = useRef<Promise<void>>(Promise.resolve());
  const accountKey = userId ? `${KEY}.${userId}` : null;
  const pendingKey = accountKey ? `${accountKey}.pending` : null;

  useEffect(() => {
    if (!userId || !accountKey || !pendingKey) return;
    let cancelled = false;
    async function hydrate() {
      let local = DEFAULT_PREFS;
      let pending = false;
      try {
        const raw = localStorage.getItem(accountKey!);
        if (raw) local = restorePrefs(JSON.parse(raw));
        const pendingRaw = localStorage.getItem(pendingKey!);
        if (pendingRaw) { local = restorePrefs(JSON.parse(pendingRaw)); pending = true; }
      } catch { /* Keep defaults on bad or unavailable storage. */ }
      try {
        const supabase = getSupabaseBrowserClient();
        const { data, error } = await supabase.from("lumora_profiles").select("preferences").eq("user_id", userId!).maybeSingle();
        if (cancelled) return;
        if (error) throw error;
        cloudReady.current = true;
        const initial = pending ? local : data ? restorePrefs(data.preferences) : local;
        lastSaved.current = pending ? "" : JSON.stringify(initial);
        setPrefs(initial);
      } catch {
        if (cancelled) return;
        setSyncError(true);
        lastSaved.current = JSON.stringify(local);
        setPrefs(local);
      } finally {
        if (!cancelled) setHydrated(true);
      }
    }
    void hydrate();
    return () => { cancelled = true; };
  }, [accountKey, pendingKey, userId]);

  useEffect(() => {
    if (!hydrated) return;
    if (typeof document !== "undefined") document.documentElement.setAttribute("data-palette", prefs.palette);
    if (!accountKey || !pendingKey || !userId) return;
    const snapshot = JSON.stringify(prefs);
    try { localStorage.setItem(accountKey, snapshot); } catch { /* Cloud is authoritative when available. */ }
    if (lastSaved.current === snapshot) return;
    try { localStorage.setItem(pendingKey, snapshot); } catch { /* Storage may be disabled. */ }
    if (!cloudReady.current) return;
    // Serialize requests so a slow older save cannot overwrite a newer one in this tab.
    lastSaved.current = snapshot;
    queue.current = queue.current.then(async () => {
      try {
        const { error } = await getSupabaseBrowserClient().from("lumora_profiles").upsert({
          user_id: userId,
          preferences: JSON.parse(snapshot),
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
        if (error) throw error;
        try { if (localStorage.getItem(pendingKey) === snapshot) localStorage.removeItem(pendingKey); } catch { /* Storage may be disabled. */ }
        setSyncError(false);
      } catch {
        setSyncError(true);
        // Only clear the latest snapshot; allow the next preference change to retry.
        if (lastSaved.current === snapshot) lastSaved.current = "";
      }
    });
  }, [prefs, hydrated, accountKey, pendingKey, userId]);

  const value = useMemo<Ctx>(() => ({
    prefs,
    update: (patch) => setPrefs(p => ({
      ...p, ...patch, interests: { ...p.interests, ...patch.interests },
    })),
    reset: () => setPrefs(DEFAULT_PREFS),
    syncError,
  }), [prefs, syncError]);

  if (userId && !hydrated) return <div className="min-h-dvh flex items-center justify-center text-sm text-muted-foreground" role="status">Opening your garden…</div>;
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useLumora() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useLumora must be used inside LumoraProvider");
  return ctx;
}
