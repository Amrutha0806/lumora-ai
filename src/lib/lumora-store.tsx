import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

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
};

const StoreCtx = createContext<Ctx | null>(null);

export function LumoraProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(raw) });
    } catch {}
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch {}
    if (typeof document !== "undefined") {
      document.documentElement.setAttribute("data-palette", prefs.palette);
    }
  }, [prefs, hydrated]);

  const value = useMemo<Ctx>(() => ({
    prefs,
    update: (patch) =>
  setPrefs((p) => ({
    ...p,
    ...patch,
    interests: {
      ...p.interests,
      ...patch.interests,
    },
  })),
    reset: () => setPrefs(DEFAULT_PREFS),
  }), [prefs]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useLumora() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useLumora must be used inside LumoraProvider");
  return ctx;
}
