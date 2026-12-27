import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getTodayNews } from "@/services/newsService";
import { createBloomFromNews } from "@/services/aiService";
import { useLumora } from "@/lib/lumora-store";
import { Lumi, Sparkles } from "@/components/Lumi";
import { TODAY_BLOOMS } from "@/lib/blooms";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/today")({
  component: Today,
});

function computeGreeting() {
  const h = new Date().getHours();
  if (h < 5) return "Good night";
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  if (h < 21) return "Good evening";
  return "Good night";
}

function Today() {
  const { prefs } = useLumora();
  const navigate = useNavigate();
  const done = prefs.completedToday;
  const [blooms, setBlooms] = useState(TODAY_BLOOMS);
  const recommended = blooms.slice(0, 2);
  const exploreMore = blooms.slice(2);
  const total = blooms.length;
  const progress = Math.round((done / total) * 100);
  const readMins = Math.max(3, total * 1); // rough estimate
  // Avoid SSR/CSR mismatch — compute greeting after mount
  const [greet, setGreet] = useState("Hello");
  useEffect(() => setGreet(computeGreeting()), []);



useEffect(() => {

  async function loadNews() {

    try {

      const news = await getTodayNews();

      const generatedBlooms = news.map((article) =>
    createBloomFromNews(article, prefs.interests)
);

generatedBlooms.sort((a, b) => {
    const scoreA =
        prefs.interests[
            a.category.toLowerCase() as keyof typeof prefs.interests
        ] ?? 0;

    const scoreB =
        prefs.interests[
            b.category.toLowerCase() as keyof typeof prefs.interests
        ] ?? 0;

    return scoreB - scoreA;
});

      setBlooms(generatedBlooms);

    } catch (error) {

      console.log("Using default blooms", error);

    }

  }


  loadNews();

}, [prefs.interests]);

  return (
    <div className="px-5 pt-6 pb-8 max-w-md mx-auto">
      {/* greeting */}
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">{greet} <Sparkles /></p>
          <h1 className="text-[26px] font-semibold leading-snug mt-1">
            I found a few things<br />worth knowing today.
          </h1>
        </div>
        <Lumi size={72} mood="happy" />
      </div>

      {/* progress card */}
      <div className="glass rounded-3xl p-5 mb-4">
        <div className="flex items-center justify-between mb-2.5">
          <div className="text-sm font-medium">Today's Blooms</div>
          <div className="text-xs text-muted-foreground">~{readMins} min read</div>
        </div>
        <div className="h-1.5 rounded-full bg-foreground/8 overflow-hidden">
          <div className="h-full grad-primary transition-all duration-700" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="text-xl tracking-[0.2em]">
            {Array.from({ length: total }).map((_, i) => (
              <span key={i}>{i < done ? "🌸" : "🤍"}</span>
            ))}
          </div>
          <div className="text-xs text-muted-foreground">{done} of {total} discoveries</div>
        </div>
      </div>

      <button
        onClick={() => navigate({ to: "/bloom" })}
        className="w-full grad-primary text-primary-foreground rounded-3xl py-4 font-semibold shadow-soft mb-6 active:scale-[0.98] transition"
      >
        {done === 0 ? "Start Today's Bloom ✨" : done >= total ? "Revisit today's Blooms" : "Continue blooming ✨"}
      </button>

      {/* category preview chips */}
      <div className="mb-3 text-sm font-semibold text-muted-foreground">A peek at today</div>
      <div className="space-y-2.5">
        {recommended.map((b, i) => (
          <Link key={b.id} to="/bloom" search={{ start: i }} className="glass rounded-2xl p-3.5 flex items-center gap-3 active:scale-[0.99] transition">
            <div className={cn("h-11 w-11 rounded-2xl grid place-items-center text-xl grad-primary text-primary-foreground shrink-0")}>{b.emoji}</div>
            <div className="min-w-0 flex-1">
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{b.category}</div>
              <div className="text-sm font-medium truncate">{b.title}</div>
            </div>
            <span className="text-muted-foreground">→</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
