import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { EXPLORE_BLOOMS } from "@/lib/blooms";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/explore")({
  component: Explore,
});

const TABS = ["Trending", "AI", "Technology", "Science", "Business", "World", "Career"];

function Explore() {
  const [tab, setTab] = useState("Trending");
  const items = EXPLORE_BLOOMS[tab] ?? [];
  return (
    <div className="px-5 pt-6 max-w-md mx-auto">
      <h1 className="text-2xl font-semibold mb-1">Explore 🌎</h1>
      <p className="text-sm text-muted-foreground mb-4">Lumi handles the personalization — no endless feed.</p>

      <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-3 scrollbar-hide">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={cn("shrink-0 px-3.5 py-1.5 rounded-full text-sm transition",
              tab === t ? "grad-primary text-primary-foreground shadow-soft" : "glass")}>
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-3 mt-1">
        {items.length === 0 && (
          <div className="glass rounded-3xl p-6 text-center text-sm text-muted-foreground">
            No blooms in this category right now. Try Trending ✨
          </div>
        )}
        {items.map((b, i) => (
          <Link key={b.id} to="/bloom" search={{ start: i }} className="block glass rounded-3xl p-4 active:scale-[0.99] transition">
            <div className="flex items-start gap-3">
              <div className="h-12 w-12 rounded-2xl grid place-items-center text-2xl grad-primary text-primary-foreground shrink-0">{b.emoji}</div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{b.category}</div>
                <div className="font-semibold leading-snug">{b.title}</div>
                <div className="text-sm text-muted-foreground mt-1 line-clamp-2">{b.short}</div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
