import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { TODAY_BLOOMS, type Bloom } from "@/lib/blooms";
import { useLumora } from "@/lib/lumora-store";
import { Lumi } from "@/components/Lumi";
import { cn } from "@/lib/utils";
import { z } from "zod";

const SENSITIVE_KEYWORDS = ["death", "war", "disaster", "tragedy", "killed", "earthquake"];

export const Route = createFileRoute("/bloom")({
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

  useEffect(() => {
    update({ completedToday: Math.max(prefs.completedToday, idx) });
     
  }, [idx]);

  const next = () => {
    if (isLast) {
      update({ completedToday: blooms.length, streak: prefs.streak + 1, lastBloomDate: new Date().toISOString() });
      navigate({ to: "/today" });
    } else {
      setShowLearn(false);
      setIdx((i) => i + 1);
    }
  };
  const prev = () => { setShowLearn(false); setIdx((i) => Math.max(0, i - 1)); };

  const save = () => {
    if (!prefs.savedBlooms.includes(bloom.id)) {
      update({ savedBlooms: [...prefs.savedBlooms, bloom.id] });
    }
  };

  return (
    <div className="min-h-dvh flex flex-col safe-top">
      {/* top bar */}
      <div className="px-5 pt-4 flex items-center justify-between">
        <button onClick={() => navigate({ to: "/today" })} className="text-sm text-muted-foreground">✕ Close</button>
        <div className="text-sm font-medium">{idx + 1} / {blooms.length}</div>
        <button onClick={save} className="text-sm text-primary font-medium">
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
  "Connecting the bigger picture",
  "Simplifying for you",
];

function LearnMore({ bloom, perspective, onBack }: { bloom: Bloom; perspective: boolean; onBack: () => void }) {
  const [stage, setStage] = useState(0);
  const [typed, setTyped] = useState("");
  const [instant, setInstant] = useState(false);
  const fullText = useMemo(() => buildDeepText(bloom, perspective), [bloom, perspective]);

  useEffect(() => {
    if (instant) { setStage(STAGES.length); setTyped(fullText); return; }
    if (stage < STAGES.length) {
      const t = setTimeout(() => setStage((s) => s + 1), 550);
      return () => clearTimeout(t);
    }
  }, [stage, instant, fullText]);

  useEffect(() => {
    if (instant) return;
    if (stage < STAGES.length) return;
    let i = 0;
    const id = setInterval(() => {
      i += 3;
      setTyped(fullText.slice(0, i));
      if (i >= fullText.length) clearInterval(id);
    }, 18);
    return () => clearInterval(id);
  }, [stage, fullText, instant]);

  if (stage < STAGES.length) {
    return (
      <div className="glass rounded-3xl p-6 flex flex-col items-center text-center gap-4 mt-6 animate-fade-in">
        <Lumi size={104} mood="thinking" />
        <div className="text-sm text-muted-foreground">Lumi is connecting ideas ✨</div>
        <div className="space-y-2 w-full text-left">
          {STAGES.map((s, i) => (
            <div key={s} className={cn("text-sm transition-all flex items-center gap-2", i < stage ? "text-foreground" : i === stage ? "text-primary" : "text-muted-foreground/50")}>
              <span className="w-4 inline-block">{i < stage ? "✓" : i === stage ? "•" : ""}</span>
              <span>{s}</span>
            </div>
          ))}
        </div>
        <button onClick={() => setInstant(true)} className="text-xs text-muted-foreground underline-offset-4 hover:underline mt-1">
          Show instantly
        </button>
      </div>
    );
  }

  const done = typed.length >= fullText.length;
  return (
    <div className="space-y-4 animate-fade-in">
      <button onClick={onBack} className="text-sm text-muted-foreground">← Back to bloom</button>
      <div className="glass rounded-3xl p-6">
        <div className="flex items-center gap-3 mb-4">
          <Lumi size={48} mood={done ? "happy" : "thinking"} />
          <div className="flex-1">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Deep Bloom ✨</div>
            <h3 className="font-semibold leading-tight">{bloom.title}</h3>
          </div>
          {!done && !instant && (
            <button onClick={() => { setTyped(fullText); }} className="text-[11px] text-muted-foreground underline-offset-4 hover:underline">
              Show instantly
            </button>
          )}
        </div>
        <div className={cn("text-[15px] leading-relaxed whitespace-pre-line", !done && "tw-cursor")}>{typed}</div>
        {done && (
          <div className="mt-5 pt-4 border-t border-foreground/10">
            <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Sources</div>
            <ul className="text-sm space-y-1">
              {bloom.deep.sources.map((s) => (
                <li key={s} className="flex gap-2"><span className="text-primary">·</span>{s}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function buildDeepText(b: Bloom, perspective: boolean) {
  const parts = [
    `🌱 What happened\n${b.deep.what}`,
    `🌎 Why it matters\n${b.deep.why}`,
    `🧩 Bigger picture\n${b.deep.bigger}`,
    `✨ Personalized insight\n${b.deep.impact}`,
  ];
  if (perspective) {
    parts.push(`🔄 Different perspectives\nSupporters see this as overdue progress. Skeptics worry about pace and side-effects. A neutral read: the trend is real, the details still unfolding.`);
  }
  return parts.join("\n\n");
}

function buildDeepText(b: Bloom, perspective: boolean) {
  const parts = [
    `🌱 What happened\n${b.deep.what}`,
    `💡 Why it matters\n${b.deep.why}`,
    `🌍 The bigger picture\n${b.deep.bigger}`,
    `🎯 Impact\n${b.deep.impact}`,
  ];
  if (perspective) {
    parts.push(`🔄 Different perspectives\nSupporters see this as overdue progress. Skeptics worry about pace and side-effects. A neutral read: the trend is real, the details still unfolding.`);
  }
  return parts.join("\n\n");
}
