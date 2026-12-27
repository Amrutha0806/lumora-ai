import { requireAuth } from "@/lib/require-auth";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { Bloom } from "@/lib/blooms";
import { useLumora } from "@/lib/lumora-store";
import { Lumi } from "@/components/Lumi";
import { cn } from "@/lib/utils";
import { generateDeepBloom } from "@/services/geminiService";
import { generateMeme } from "@/lib/api/gemini.functions";
import { fallbackDeep, type DeepBloom, type DeepRequest } from "@/lib/deep-bloom";
import { z } from "zod";

export const Route = createFileRoute("/bloom")({
  beforeLoad: requireAuth,
  validateSearch: z.object({
    start: z.number().int().min(0).optional(),
    bloomId: z.string().optional(),
    mode: z.enum(["today", "explore", "saved"]).optional(),
    category: z
      .enum(["AI", "Technology", "World", "Business", "Science", "Career", "Local"])
      .optional(),
  }),
  component: BloomSession,
});

function BloomSession() {
  const { start, bloomId, mode = "today", category } = Route.useSearch();
  const { blooms, allBlooms, saved, hydrated, feedStatus } = useLumora();
  const pool = mode === "saved" ? saved : mode === "explore" ? allBlooms : blooms;
  const source =
    mode === "explore" && category ? pool.filter((b) => b.category === category) : pool;
  if (!hydrated || (mode !== "saved" && feedStatus === "loading")) {
    return (
      <div className="min-h-dvh flex items-center justify-center flex-col gap-4">
        <Lumi size={90} mood="thinking" />
        <p role="status">Gathering discoveries…</p>
      </div>
    );
  }
  return (
    <ReaderLaunch
      key={mode + ":" + (category ?? "") + ":" + (bloomId ?? start ?? 0)}
      source={source}
      bloomId={bloomId}
      start={start}
      mode={mode}
    />
  );
}

function ReaderLaunch({
  source,
  bloomId,
  start,
  mode,
}: {
  source: Bloom[];
  bloomId?: string;
  start?: number;
  mode: "today" | "explore" | "saved";
}) {
  const navigate = useNavigate();
  const [deck] = useState(source);
  const index = bloomId
    ? deck.findIndex((b) => b.id === bloomId)
    : Math.min(start ?? 0, deck.length - 1);
  if (index < 0 || !deck.length)
    return (
      <div className="px-5 pt-12 max-w-md mx-auto">
        <div className="glass p-6 rounded-3xl text-center">
          <p className="mb-4">This discovery is no longer available.</p>
          <button
            className="text-primary"
            onClick={() => navigate({ to: mode === "saved" ? "/garden" : "/today" })}
          >
            Go back
          </button>
        </div>
      </div>
    );
  return <Reader initialDeck={deck} initialIndex={index} mode={mode} />;
}

function Reader({
  initialDeck,
  initialIndex,
  mode,
}: {
  initialDeck: Bloom[];
  initialIndex: number;
  mode: "today" | "explore" | "saved";
}) {
  const navigate = useNavigate();
  const { prefs, markOpened, markRead, toggleSave } = useLumora();
  const [deck] = useState(initialDeck);
  const [idx, setIdx] = useState(initialIndex);
  const [showLearn, setShowLearn] = useState(false);
  const bloom = deck[idx];
  const isLast = idx >= deck.length - 1;
  const isSaved = prefs.savedBlooms.includes(bloom.id);
  const close = () =>
    navigate({ to: mode === "saved" ? "/garden" : mode === "explore" ? "/explore" : "/today" });
  useEffect(() => {
    markOpened(bloom);
  }, [bloom, markOpened]);
  const next = () => {
    markRead(bloom);
    if (isLast) close();
    else {
      setShowLearn(false);
      setIdx((i) => i + 1);
    }
  };
  const prev = () => {
    setShowLearn(false);
    setIdx((i) => Math.max(0, i - 1));
  };

  return (
    <div className="min-h-dvh flex flex-col safe-top">
      <div className="px-5 pt-4 flex items-center justify-between">
        <button onClick={close} className="text-sm text-muted-foreground">
          ✕ Close
        </button>
        <div className="text-sm font-medium">
          {idx + 1} / {deck.length}
        </div>
        <button
          onClick={() => toggleSave(bloom)}
          aria-pressed={isSaved}
          className="text-sm text-primary font-medium"
        >
          {isSaved ? "★ Saved" : "☆ Save"}
        </button>
      </div>
      <div className="px-5 mt-3 flex gap-1.5">
        {deck.map((_, i) => (
          <div
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-all",
              i <= idx ? "grad-primary" : "bg-foreground/10",
            )}
          />
        ))}
      </div>
      <div className="flex-1 px-5 pt-6 pb-32 max-w-md w-full mx-auto">
        {!showLearn ? (
          <BloomCard
            bloom={bloom}
            style={prefs.learningStyle}
            onLearnMore={() => setShowLearn(true)}
          />
        ) : (
          <LearnMore key={bloom.id} bloom={bloom} onBack={() => setShowLearn(false)} />
        )}
      </div>
      <div className="fixed bottom-0 inset-x-0 safe-bottom px-5 pb-4 pt-3 bg-gradient-to-t from-background/95 to-transparent">
        <div className="max-w-md mx-auto flex gap-3">
          <button
            onClick={prev}
            disabled={idx === 0}
            aria-label="Previous discovery"
            className="px-5 py-3.5 rounded-2xl glass text-sm font-medium disabled:opacity-40"
          >
            ←
          </button>
          <button
            onClick={next}
            className="flex-1 grad-primary text-primary-foreground rounded-2xl py-3.5 font-semibold shadow-soft"
          >
            {isLast ? "Finish bloom 🌸" : "Next discovery →"}
          </button>
        </div>
      </div>
    </div>
  );
}

function BloomCard({
  bloom,
  style,
  onLearnMore,
}: {
  bloom: Bloom;
  style: "classic" | "fun" | "deep" | "professional";
  onLearnMore: () => void;
}) {
  // sensitive guard: never fun
  const effectiveStyle = style === "fun" && bloom.sensitive ? "classic" : style;
  const explanation = bloom.explanations[effectiveStyle];
  const { prefs } = useLumora();
  const wantsMeme = effectiveStyle === "fun" && !!bloom.article;
  const meme = useQuery({
    queryKey: ["meme-bloom", bloom.id, prefs.primaryLanguage],
    queryFn: () =>
      generateMeme({
        data: {
          title: bloom.title.slice(0, 400),
          description: bloom.short.slice(0, 1800),
          category: bloom.category,
          language: prefs.primaryLanguage,
          sensitive: !!bloom.sensitive,
        },
      }),
    enabled: wantsMeme,
    staleTime: 30 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const captions =
    wantsMeme && meme.data?.status === "ai" && meme.data.meme.kind === "meme"
      ? meme.data.meme
      : undefined;

  return (
    <div className="glass rounded-3xl p-6 shadow-soft animate-breathe">
      <div className="flex items-center justify-between mb-4">
        <span className="text-[11px] uppercase tracking-wider px-2.5 py-1 rounded-full bg-primary/10 text-primary font-semibold">
          {bloom.category}
        </span>
        <span className="text-3xl">{bloom.emoji}</span>
      </div>
      <h2 className="text-2xl font-semibold leading-snug mb-3">{bloom.title}</h2>

      {captions ? (
        <div
          className="rounded-2xl overflow-hidden border border-gold/40 mb-4"
          aria-label="AI-generated news meme"
        >
          <div className="bg-foreground/5 p-4 text-center">
            <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
              Lumi's meme ✨
            </div>
            <p className="font-semibold text-lg leading-tight">{captions.top}</p>
          </div>
          <div className="grad-primary flex flex-col items-center py-5 px-4 text-primary-foreground">
            <span className="text-5xl mb-3" aria-hidden="true">
              {bloom.emoji}
            </span>
            <p className="font-semibold text-center text-lg leading-snug">{captions.bottom}</p>
          </div>
          <div className="p-3 text-xs text-muted-foreground">
            AI-generated captions · check the original source.
          </div>
        </div>
      ) : effectiveStyle === "fun" && !bloom.article ? (
        <div className="rounded-2xl bg-gold/15 border border-gold/30 p-4 mb-4">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
            ✨ Lumi's Spark
          </div>
          <p className="text-[15px] leading-relaxed">{explanation}</p>
        </div>
      ) : (
        <div className="mb-4">
          <p className="text-[15px] leading-relaxed">{explanation}</p>
          {wantsMeme && meme.isPending && (
            <p role="status" className="mt-2 text-xs text-muted-foreground">
              Lumi is preparing a meme…
            </p>
          )}
          {wantsMeme && !meme.isPending && (meme.isError || meme.data?.status === "fallback") && (
            <p className="mt-2 text-xs text-muted-foreground">
              Meme unavailable · original summary shown.
            </p>
          )}
          {wantsMeme && meme.data?.status === "ai" && meme.data.meme.kind === "plain" && (
            <p className="mt-2 text-xs text-muted-foreground">
              Lumi chose a factual summary for this story.
            </p>
          )}
        </div>
      )}

      {bloom.article ? (
        <a
          href={bloom.article.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block text-xs text-muted-foreground mb-4 underline-offset-4 hover:underline"
        >
          {bloom.article.source} · {bloom.article.publishedAt.slice(0, 10)} · Original article
        </a>
      ) : (
        <p className="text-xs text-muted-foreground mb-4">Sample discovery · not current news</p>
      )}
      <div className="rounded-2xl border border-foreground/10 p-3 flex gap-2.5 items-start mb-5">
        <Lumi size={36} mood="calm" />
        <div>
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
            Why Lumi picked this
          </div>
          <div className="text-sm">{bloom.why}</div>
        </div>
      </div>

      <button
        onClick={onLearnMore}
        className="w-full rounded-2xl py-3 font-semibold border border-primary/30 text-primary hover:bg-primary/5 transition"
      >
        Learn More ✨
      </button>
    </div>
  );
}

interface Section {
  icon: string;
  title: string;
  body: string;
}
function buildSections(deep: DeepBloom, perspective: boolean): Section[] {
  const sections = [
    { icon: "🌱", title: "What happened", body: deep.what },
    { icon: "🌎", title: "Why it matters", body: deep.why },
    { icon: "🧩", title: "Bigger picture", body: deep.bigger },
    { icon: "💡", title: "Real-world relevance", body: deep.career },
    { icon: "✨", title: "Lumi’s insight", body: deep.insight },
    { icon: "🌱", title: "Lumi asks…", body: deep.reflection },
  ];
  if (perspective && deep.perspective)
    sections.push({ icon: "🔄", title: "Different perspectives", body: deep.perspective });
  return sections;
}

function LearnMore({ bloom, onBack }: { bloom: Bloom; onBack: () => void }) {
  const { prefs, toggleSave, markRead } = useLumora();
  const [request] = useState<DeepRequest>(() => ({
    title: bloom.title.slice(0, 400),
    description: bloom.short.slice(0, 3000),
    content: bloom.article?.content?.slice(0, 8000),
    source: (bloom.article?.source ?? "Sample discovery").slice(0, 200),
    category: bloom.category,
    style: bloom.sensitive ? "classic" : prefs.learningStyle,
    language: prefs.comfortLanguage,
    career: prefs.purpose === "career" ? prefs.careerField?.slice(0, 120) : undefined,
    interests: Object.entries(prefs.interests)
      .filter(([, n]) => n > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k]) => k),
    perspective: prefs.perspective,
    sensitive: !!bloom.sensitive,
  }));
  const result = useQuery({
    queryKey: ["deep-bloom", bloom.id, request],
    queryFn: () => generateDeepBloom({ data: request }),
    enabled: !!bloom.article,
    staleTime: 30 * 60 * 1000,
    retry: false,
    refetchOnWindowFocus: false,
  });
  if (bloom.article && result.isPending)
    return (
      <div className="glass rounded-3xl p-6 flex flex-col items-center text-center gap-4 mt-6 animate-fade-in">
        <Lumi size={108} mood="thinking" />
        <div role="status" className="text-sm text-muted-foreground">
          Lumi is preparing your explanation from the article…
        </div>
        <button onClick={onBack} className="text-sm text-primary">
          ← Back to bloom
        </button>
      </div>
    );
  const ai = result.data?.status === "ai" ? result.data.deep : undefined;
  return (
    <DeepReader
      bloom={bloom}
      deep={ai ?? fallbackDeep(bloom)}
      perspective={request.perspective}
      isAI={!!ai}
      onBack={onBack}
      onSave={() => toggleSave(bloom)}
      saved={prefs.savedBlooms.includes(bloom.id)}
      onRead={() => markRead(bloom)}
      read={prefs.readIds.includes(bloom.id)}
    />
  );
}

function DeepReader({
  bloom,
  deep,
  perspective,
  isAI,
  onBack,
  onSave,
  saved,
  onRead,
  read,
}: {
  bloom: Bloom;
  deep: DeepBloom;
  perspective: boolean;
  isAI: boolean;
  onBack: () => void;
  onSave: () => void;
  saved: boolean;
  onRead: () => void;
  read: boolean;
}) {
  const sections = useMemo(() => buildSections(deep, perspective), [deep, perspective]);
  const [secIdx, setSecIdx] = useState(0);
  const [chars, setChars] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const allDone = skipped || secIdx >= sections.length;
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      setSkipped(true);
  }, []);
  useEffect(() => {
    if (allDone) return;
    const body = sections[secIdx].body;
    if (chars >= body.length) {
      const t = setTimeout(() => {
        setSecIdx((i) => i + 1);
        setChars(0);
      }, 400);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setChars((c) => Math.min(body.length, c + 3)), 16);
    return () => clearTimeout(t);
  }, [allDone, secIdx, chars, sections]);

  return (
    <div className="space-y-4 animate-fade-in">
      <button onClick={onBack} className="text-sm text-muted-foreground">
        ← Back to bloom
      </button>
      <div className="glass rounded-3xl p-5 flex items-center gap-3 sticky top-2 z-10">
        <Lumi size={56} mood={bloom.sensitive ? "calm" : allDone ? "happy" : "thinking"} />
        <div className="flex-1 min-w-0">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Lumi ✨</div>
          <div className="text-sm font-medium">
            {isAI ? "Here's what I discovered for you." : "Here's the available context."}
          </div>
          <div className="text-xs text-muted-foreground">
            {isAI
              ? "AI explanation · based on the supplied article"
              : bloom.article
                ? "AI unavailable · source summary and reading prompts"
                : "Sample explanation · demo"}
          </div>
        </div>
        {!allDone && (
          <button
            onClick={() => setSkipped(true)}
            className="text-[11px] text-muted-foreground underline-offset-4 hover:underline shrink-0"
          >
            Show instantly
          </button>
        )}
      </div>
      <div className="glass rounded-3xl p-6 space-y-5">
        {sections.map((s, i) => {
          const current = !skipped && i === secIdx;
          const past = skipped || i < secIdx;
          if (!current && !past) return null;
          return (
            <div key={s.title} className="animate-fade-in">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-lg">{s.icon}</span>
                <h4 className="text-sm font-semibold tracking-tight">{s.title}</h4>
              </div>
              <p
                className={cn(
                  "text-[15px] leading-relaxed whitespace-pre-line",
                  current && chars < s.body.length && "tw-cursor",
                )}
              >
                {past ? s.body : s.body.slice(0, chars)}
              </p>
            </div>
          );
        })}
      </div>
      {allDone && (
        <div className="space-y-3 animate-fade-in">
          <div className="glass rounded-3xl p-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
              {bloom.article ? "Original source" : "Sample source labels"}
            </div>
            {bloom.article ? (
              <a
                className="text-sm text-primary underline"
                href={bloom.article.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {bloom.article.source} · {bloom.article.publishedAt.slice(0, 10)}
              </a>
            ) : (
              <ul className="text-sm space-y-1">
                {bloom.deep.sources.map((src) => (
                  <li key={src}>{src}</li>
                ))}
              </ul>
            )}
            {isAI && (
              <p className="mt-2 text-xs text-muted-foreground">
                AI can make mistakes. Check the original reporting for important details.
              </p>
            )}
          </div>
          <button
            onClick={onRead}
            disabled={read}
            className="w-full rounded-2xl py-3 glass text-sm font-semibold disabled:opacity-60"
          >
            {read ? "✓ Read today" : "Mark as read 🌸"}
          </button>
          <button
            onClick={onSave}
            aria-pressed={saved}
            className={cn(
              "w-full rounded-2xl py-3.5 font-semibold transition active:scale-[0.98]",
              saved
                ? "glass text-muted-foreground"
                : "grad-primary text-primary-foreground shadow-soft",
            )}
          >
            {saved ? "★ Saved · tap to remove" : "Save to Garden 🌱"}
          </button>
        </div>
      )}
    </div>
  );
}
