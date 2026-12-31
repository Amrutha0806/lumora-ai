import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useOnline } from "@/hooks/use-online";
import { useQuery } from "@tanstack/react-query";
import { TODAY_BLOOMS, type Bloom } from "./blooms";
import { createBloomFromNews } from "../services/aiService";
import { getTodayNews } from "../services/newsService";
import { dailyDeck, rankBlooms } from "./news-ranking";
import { profileStorageKey, PreferencesSchema } from "./account-backup";
import { recommendationScores } from "./lumi-intelligence";
import { providerLanguage } from "./provider-policy";
import { normalizeFeedRegion, feedReady } from "./feed-request";
import {
  EMPTY_INTERESTS,
  localDay,
  recordOpen,
  recordRead,
  rollDay,
  toggleSaved,
  type LearningProgress,
} from "./learning-progress";

export type Palette = "sakura" | "ocean" | "cosmic" | "nature";
export type Purpose = "career" | "world" | "smarter" | "build" | "exploring";
export type LearningStyle = "classic" | "fun" | "deep" | "professional";
export type NotifyTime = "morning" | "afternoon" | "night" | "custom";
export type LocationMode = "auto" | "manual" | "global";

export interface Prefs extends LearningProgress {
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
  savedDetails: {},
  interests: EMPTY_INTERESTS,
  openedIds: [],
  readIds: [],
  completedToday: 0,
  streak: 0,
};

type Ctx = {
  prefs: Prefs;
  hydrated: boolean;
  update: (patch: Partial<Prefs>) => void;
  reset: () => void;
  replacePrefs: (prefs: Prefs) => void;
  blooms: Bloom[];
  allBlooms: Bloom[];
  saved: Bloom[];
  feedStatus: "loading" | "live" | "demo";
  refreshFeed: () => void;
  markOpened: (bloom: Bloom) => void;
  markRead: (bloom: Bloom) => void;
  toggleSave: (bloom: Bloom) => void;
};
const StoreCtx = createContext<Ctx | null>(null);

export function LumoraProvider({ children, userId }: { children: ReactNode; userId?: string }) {
  const KEY = profileStorageKey(userId);
  const online = useOnline();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);
  const [day, setDay] = useState("");
  const [region, setRegion] = useState<string | null>(null);
  const desiredRegion = normalizeFeedRegion(prefs.location, prefs.locationLabel);
  const language = providerLanguage(prefs.primaryLanguage);
  useEffect(() => {
    const today = localDay();
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const old = JSON.parse(raw) as Partial<Prefs>;
        const details = { ...(old.savedDetails ?? {}) };
        for (const b of TODAY_BLOOMS)
          if (old.savedBlooms?.includes(b.id) && !details[b.id]) details[b.id] = b;
        setPrefs(
          rollDay(
            {
              ...DEFAULT_PREFS,
              ...old,
              interests: { ...EMPTY_INTERESTS, ...old.interests },
              savedDetails: details,
            },
            today,
          ),
        );
      } else setPrefs(rollDay(DEFAULT_PREFS, today));
    } catch {
      setPrefs(rollDay(DEFAULT_PREFS, today));
    }
    setDay(today);
    setHydrated(true);
  }, []);
  useEffect(() => {
    if (!hydrated) return;
    const timer = setInterval(() => {
      const today = localDay();
      setDay(today);
      setPrefs((p) => rollDay(p, today));
    }, 30000);
    return () => clearInterval(timer);
  }, [hydrated]);
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(prefs));
    } catch {
      /* Storage may be disabled. */
    }
  }, [prefs, hydrated]);
  useEffect(() => {
    if (hydrated) document.documentElement.setAttribute("data-palette", prefs.palette);
  }, [prefs.palette, hydrated]);
  useEffect(() => {
    if (!hydrated || region === desiredRegion) return;
    // Initial hydration must settle the saved region before fetching global news.
    if (region === null) {
      setRegion(desiredRegion);
      return;
    }
    const timeout = setTimeout(() => setRegion(desiredRegion), 900);
    return () => clearTimeout(timeout);
  }, [hydrated, desiredRegion, region]);

  const enabled = feedReady(hydrated, prefs.onboarded, online, day, region, desiredRegion);
  const query = useQuery({
    queryKey: ["daily-news", userId ?? "guest", day, language, desiredRegion],
    queryFn: () => getTodayNews({ language, region: desiredRegion || undefined }),
    enabled,
    staleTime: 30 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const feedStatus =
    !hydrated || (online && prefs.onboarded && query.isPending)
      ? "loading"
      : query.data?.length
        ? "live"
        : "demo";
  const scores = useMemo(
    () => recommendationScores(prefs),
    [prefs.interests, prefs.purpose, prefs.careerField],
  );
  const allBlooms = useMemo(
    () =>
      rankBlooms(
        query.data?.length
          ? query.data.map((a) => createBloomFromNews(a, prefs.interests, scores))
          : TODAY_BLOOMS,
        scores,
      ),
    [query.data, prefs.interests, scores],
  );
  const blooms = useMemo(() => dailyDeck(allBlooms, scores), [allBlooms, scores]);
  const saved = useMemo(
    () =>
      prefs.savedBlooms.flatMap((id) => {
        const b =
          prefs.savedDetails[id] ??
          allBlooms.find((b) => b.id === id) ??
          TODAY_BLOOMS.find((b) => b.id === id);
        return b ? [b] : [];
      }),
    [prefs.savedBlooms, prefs.savedDetails, allBlooms],
  );
  const markOpened = useCallback(
    (bloom: Bloom) => setPrefs((p) => recordOpen(p, bloom, localDay())),
    [],
  );
  const markRead = useCallback(
    (bloom: Bloom) => setPrefs((p) => recordRead(p, bloom, localDay())),
    [],
  );
  const toggleSave = useCallback((bloom: Bloom) => setPrefs((p) => toggleSaved(p, bloom)), []);
  const update = useCallback(
    (patch: Partial<Prefs>) =>
      setPrefs((p) => ({ ...p, ...patch, interests: { ...p.interests, ...patch.interests } })),
    [],
  );
  const reset = useCallback(() => setPrefs(rollDay(DEFAULT_PREFS, localDay())), []);
  const replacePrefs = useCallback(
    (value: Prefs) => setPrefs(rollDay(PreferencesSchema.parse(value), localDay())),
    [],
  );
  const refreshFeed = () => {
    if (enabled && !query.isFetching) void query.refetch();
  };

  return (
    <StoreCtx.Provider
      value={{
        prefs,
        hydrated,
        update,
        reset,
        replacePrefs,
        blooms,
        allBlooms,
        saved,
        feedStatus,
        refreshFeed,
        markOpened,
        markRead,
        toggleSave,
      }}
    >
      {children}
    </StoreCtx.Provider>
  );
}
export function useLumora() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useLumora must be used inside LumoraProvider");
  return ctx;
}
