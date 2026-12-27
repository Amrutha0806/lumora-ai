import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useLumora } from "@/lib/lumora-store";
import { BloomPreviewCard } from "@/components/BloomPreviewCard";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/explore")({
  component: Explore,
});

const TABS = ["Trending", "AI", "Technology", "Science", "Business", "World", "Career", "Local"];

function Explore() {
  const [tab, setTab] = useState("Trending");
  const { allBlooms, feedStatus } = useLumora();
  const items = tab === "Trending" ? allBlooms : allBlooms.filter((b) => b.category === tab);
  return (
    <div className="px-5 pt-6 max-w-md mx-auto">
      <h1 className="text-2xl font-semibold mb-1">Explore 🌎</h1>
      <p className="text-sm text-muted-foreground mb-4">
        Lumi handles the personalization — no endless feed.
      </p>

      <div className="flex gap-2 overflow-x-auto -mx-5 px-5 pb-3 scrollbar-hide">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "shrink-0 px-3.5 py-1.5 rounded-full text-sm transition",
              tab === t ? "grad-primary text-primary-foreground shadow-soft" : "glass",
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="space-y-3 mt-1">
        {feedStatus !== "loading" && items.length === 0 && (
          <div className="glass rounded-3xl p-6 text-center text-sm text-muted-foreground">
            No blooms in this category right now. Try Trending ✨
          </div>
        )}
        {feedStatus === "loading" ? (
          <p role="status" className="text-sm text-muted-foreground">
            Gathering stories…
          </p>
        ) : (
          <>
            {feedStatus === "demo" && (
              <p className="text-sm text-muted-foreground">
                Sample discoveries — live news unavailable.
              </p>
            )}
            {feedStatus === "live" && (
              <p className="text-xs text-muted-foreground">
                Recent GNews headlines · publication times may be delayed.
              </p>
            )}
            {items.map((b) => (
              <BloomPreviewCard
                key={b.id}
                bloom={b}
                mode="explore"
                category={tab === "Trending" ? undefined : b.category}
                details
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
