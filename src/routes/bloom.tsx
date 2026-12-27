import { requireAuth } from "@/lib/require-auth";
import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { TODAY_BLOOMS, type Bloom } from "@/lib/blooms";
import { useLumora } from "@/lib/lumora-store";
import { Lumi } from "@/components/Lumi";
import { cn } from "@/lib/utils";
import { z } from "zod";

const SENSITIVE_KEYWORDS = ["death", "war", "disaster", "tragedy", "killed", "earthquake"];

export const Route = createFileRoute("/bloom")({
  beforeLoad: requireAuth,
  validateSearch: z.object({
    start: z.number().int().min(0).optional(),
  }),
  component: BloomSession,
});

function BloomSession() {
  const navigate = useNavigate();
  const { start } = useSearch({ from: "/bloom" }) as { start?: number };
  const { prefs, update } = useLumora();
  const [idx, setIdx] = useState<number>(start ?? 0);
  const [showLearn, setShowLearn] = useState(false);
  const blooms = TODAY_BLOOMS;
const bloom = blooms[idx];
const isLast = idx >= blooms.length - 1;
const save = () => {
  const alreadySaved = prefs.savedBlooms.includes(bloom.id);
  const category = bloom.category.toLowerCase();

  update({
    savedBlooms: alreadySaved
      ? prefs.savedBlooms.filter((id) => id !== bloom.id)
      : [...prefs.savedBlooms, bloom.id],

    interests: {
      ...prefs.interests,
      [category]: alreadySaved
        ? Math.max(
            0,
            (
              prefs.interests[
                category as keyof typeof prefs.interests
              ] || 0
            ) - 10
          )
        : (
            prefs.interests[
              category as keyof typeof prefs.interests
            ] || 0
          ) + 10,
    },
  });
};
useEffect(() => {
  const category = bloom.category.toLowerCase();

  update({
    interests: {
      ...prefs.interests,
      [category]:
        (
          prefs.interests[
            category as keyof typeof prefs.interests
          ] || 0
        ) + 1,
    },
  });
}, [bloom.id]);

const next = () => {
  if (isLast) {
    navigate({ to: "/today" });
  } else {
    setShowLearn(false);
    setIdx((i) => i + 1);
  }
};
  const prev = () => { setShowLearn(false); setIdx((i) => Math.max(0, i - 1)); };
  
  return (
    <div className="min-h-dvh flex flex-col safe-top">
      {/* top bar */}
      <div className="px-5 pt-4 flex items-center justify-between">
        <button onClick={() => navigate({ to: "/today" })} className="text-sm text-muted-foreground">✕ Close</button>
        <div className="text-sm font-medium">{idx + 1} / {blooms.length}</div>
        <div className="text-sm font-medium">
  {idx + 1} / {blooms.length}
</div>

<button
   onClick={save}
  className="text-sm text-primary font-medium"
  >
  {prefs.savedBlooms.includes(bloom.id) ? "★ Saved" : "☆ Save"}
</button>

</div>
      

      {/* progress dots */}
      <div className="px-5 mt-3 flex gap-1.5">
        {blooms.map((_, i) => (
          <div key={i} className={cn("h-1 flex-1 rounded-full transition-all", i <= idx ? "grad-primary" : "bg-foreground/10")} />
        ))}
      </div>

      <div className="flex-1 px-5 pt-6 pb-32 max-w-md w-full mx-auto">
        {!showLearn ? (
          <BloomCard bloom={bloom} style={prefs.learningStyle} onLearnMore={() => setShowLearn(true)} />
        ) : (
          <LearnMore bloom={bloom} perspective={prefs.perspective} onBack={() => setShowLearn(false)} />
        )}
      </div>

      {/* bottom controls */}
      <div className="fixed bottom-0 inset-x-0 safe-bottom px-5 pb-4 pt-3 bg-gradient-to-t from-background/95 to-transparent">
        <div className="max-w-md mx-auto flex gap-3">
          <button onClick={prev} disabled={idx === 0}
            className="px-5 py-3.5 rounded-2xl glass text-sm font-medium disabled:opacity-40">←</button>
          <button onClick={next} className="flex-1 grad-primary text-primary-foreground rounded-2xl py-3.5 font-semibold shadow-soft">
            {isLast ? "Finish bloom 🌸" : "Next discovery →"}
          </button>
        </div>
      </div>
    </div>
  );
}

function isSensitive(b: Bloom) {
  if (b.sensitive) return true;
  const hay = (b.title + " " + b.short).toLowerCase();
  return SENSITIVE_KEYWORDS.some((k) => hay.includes(k));
}

function BloomCard({ bloom, style, onLearnMore }: { bloom: Bloom; style: "classic" | "fun" | "deep" | "professional"; onLearnMore: () => void }) {
  // sensitive guard: never fun
  const effectiveStyle = style === "fun" && isSensitive(bloom) ? "classic" : style;
  const explanation = bloom.explanations[effectiveStyle];

  return (
    <div className="glass rounded-3xl p-6 shadow-soft animate-breathe">
      <div className="flex items-center justify-between mb-4">
        <span className="text-[11px] uppercase tracking-wider px-2.5 py-1 rounded-full bg-primary/10 text-primary font-semibold">{bloom.category}</span>
        <span className="text-3xl">{bloom.emoji}</span>
      </div>
      <h2 className="text-2xl font-semibold leading-snug mb-3">{bloom.title}</h2>

      {effectiveStyle === "fun" ? (
        <div className="rounded-2xl bg-gold/15 border border-gold/30 p-4 mb-4">
          <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1.5">✨ Lumi's Spark</div>
          <p className="text-[15px] leading-relaxed">{explanation}</p>
        </div>
      ) : (
        <p className="text-[15px] leading-relaxed mb-4">{explanation}</p>
      )}

      <div className="rounded-2xl border border-foreground/10 p-3 flex gap-2.5 items-start mb-5">
        <Lumi size={36} mood="calm" />
        <div>
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Why Lumi picked this</div>
          <div className="text-sm">{bloom.why}</div>
        </div>
      </div>

      <button onClick={onLearnMore} className="w-full rounded-2xl py-3 font-semibold border border-primary/30 text-primary hover:bg-primary/5 transition">
        Deep Bloom ✨
      </button>
    </div>
  );
}

const STAGES = [
  "Understanding context",
  "Finding important details",
  "Connecting ideas",
  "Simplifying for you",
];

interface Section { icon: string; title: string; body: string; }

function buildSections(b: Bloom, perspective: boolean): Section[] {
  const s: Section[] = [
    { icon: "🌱", title: "What happened", body: b.deep.what },
    { icon: "🌎", title: "Why it matters", body: b.deep.why },
    { icon: "🧩", title: "Bigger picture", body: b.deep.bigger },
    { icon: "✨", title: "Why this matters to you", body: b.deep.impact },
  ];
  if (perspective) {
    s.push({ icon: "🔄", title: "Different perspectives", body: "Supporters see this as overdue progress. Skeptics worry about pace and side-effects. A neutral read: the trend is real, the details still unfolding." });
  }
  return s;
}

const TYPE_SPEED_MS = 16;     // per tick
const TYPE_CHARS_PER_TICK = 2;
const SECTION_PAUSE_MS = 550;

function LearnMore({ bloom, perspective, onBack }: { bloom: Bloom; perspective: boolean; onBack: () => void }) {
  const { prefs, update } = useLumora();
  const sections = useMemo(() => buildSections(bloom, perspective), [bloom, perspective]);

  // thinking stage
  const [stage, setStage] = useState(0);
  const thinking = stage < STAGES.length;

  // typing stage — index of current section + chars typed in it
  const [secIdx, setSecIdx] = useState(0);
  const [chars, setChars] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const saved = prefs.savedBlooms.includes(bloom.id);

const allDone = skipped || secIdx >= sections.length;
useEffect(() => {
  if (!allDone) return;

  const category = bloom.category.toLowerCase();

  update({
    interests: {
      ...prefs.interests,
      [category]:
        (
          prefs.interests[
            category as keyof typeof prefs.interests
          ] || 0
        ) + 3,
    },
  });
}, [allDone]);


  // animate thinking steps
  useEffect(() => {
    if (skipped) { setStage(STAGES.length); return; }
    if (stage < STAGES.length) {
      const t = setTimeout(() => setStage((s) => s + 1), 600);
      return () => clearTimeout(t);
    }
  }, [stage, skipped]);

  // typewriter for current section
  useEffect(() => {
    if (thinking || skipped || secIdx >= sections.length) return;
    const body = sections[secIdx].body;
    if (chars >= body.length) {
      // pause then advance
      const t = setTimeout(() => {
        setSecIdx((i) => i + 1);
        setChars(0);
      }, SECTION_PAUSE_MS);
      return () => clearTimeout(t);
    }
    const id = setTimeout(() => setChars((c) => Math.min(body.length, c + TYPE_CHARS_PER_TICK)), TYPE_SPEED_MS);
    return () => clearTimeout(id);
  }, [thinking, skipped, secIdx, chars, sections]);

  const handleSave = () => {
  const alreadySaved = prefs.savedBlooms.includes(bloom.id);
  const category = bloom.category.toLowerCase();

  update({
    savedBlooms: alreadySaved
      ? prefs.savedBlooms.filter((id) => id !== bloom.id)
      : [...prefs.savedBlooms, bloom.id],

    interests: {
      ...prefs.interests,
      [category]: alreadySaved
        ? Math.max(
            0,
            (
              prefs.interests[
                category as keyof typeof prefs.interests
              ] || 0
            ) - 10
          )
        : (
            prefs.interests[
              category as keyof typeof prefs.interests
            ] || 0
          ) + 10,
    },
  });
};

  if (thinking) {
    return (
      <div className="glass rounded-3xl p-6 flex flex-col items-center text-center gap-4 mt-6 animate-fade-in">
        <Lumi size={108} mood="thinking" />
        <div className="text-sm text-muted-foreground">Lumi is connecting ideas ✨</div>
        <div className="space-y-2 w-full text-left">
          {STAGES.map((s, i) => (
            <div key={s} className={cn(
              "text-sm transition-all flex items-center gap-2",
              i < stage ? "text-foreground" : i === stage ? "text-primary" : "text-muted-foreground/50"
            )}>
              <span className="w-4 inline-block">{i < stage ? "✓" : i === stage ? "•" : ""}</span>
              <span>{s}{i === stage ? "…" : ""}</span>
            </div>
          ))}
        </div>
        <button onClick={() => setSkipped(true)} className="text-xs text-muted-foreground underline-offset-4 hover:underline mt-1">
          Show instantly
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      <button onClick={onBack} className="text-sm text-muted-foreground">← Back to bloom</button>

      {/* Lumi header — stays visible while writing */}
      <div className="glass rounded-3xl p-5 flex items-center gap-3 sticky top-2 z-10">
        <Lumi size={56} mood={allDone ? "happy" : "thinking"} />
        <div className="flex-1 min-w-0">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Lumi ✨</div>
          <div className="text-sm font-medium truncate">
            {allDone ? "Here's what I discovered for you." : "Here's what I discovered for you…"}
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

      {/* Sections */}
      <div className="glass rounded-3xl p-6 space-y-5">
        {sections.map((s, i) => {
          const isCurrent = !skipped && i === secIdx;
          const isPast = skipped || i < secIdx;
          if (!isCurrent && !isPast) return null;
          const body = isPast ? s.body : s.body.slice(0, chars);
          const typingHere = isCurrent && chars < s.body.length;
          return (
            <div key={s.title} className="animate-fade-in">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-lg">{s.icon}</span>
                <h4 className="text-sm font-semibold tracking-tight">{s.title}</h4>
              </div>
              <p className={cn("text-[15px] leading-relaxed whitespace-pre-line", typingHere && "tw-cursor")}>
                {body}
              </p>
            </div>
          );
        })}
      </div>

      {allDone && (
        <div className="space-y-3 animate-fade-in">
          <div className="glass rounded-3xl p-5">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Sources</div>
            <ul className="text-sm space-y-1">
              {bloom.deep.sources.map((src) => (
                <li key={src} className="flex gap-2"><span className="text-primary">·</span>{src}</li>
              ))}
            </ul>
          </div>
          <button
            onClick={handleSave}
            className={cn(
              "w-full rounded-2xl py-3.5 font-semibold transition active:scale-[0.98]",
              saved ? "glass text-muted-foreground" : "grad-primary text-primary-foreground shadow-soft"
            )}
          >
            {saved ? "Saved to Garden 🌱" : "Save to Garden 🌱"}
          </button>
        </div>
      )}
    </div>
  );
}

