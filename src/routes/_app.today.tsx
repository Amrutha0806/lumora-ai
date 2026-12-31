import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useLumora } from "@/lib/lumora-store";
import { Lumi, Sparkles } from "@/components/Lumi";
import { useOnline } from "@/hooks/use-online";
import { isSampleRelease } from "@/lib/release-channel";
import { BloomPreviewCard } from "@/components/BloomPreviewCard";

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
  const { prefs, blooms, feedStatus, refreshFeed } = useLumora();
  const navigate = useNavigate();
  const online = useOnline();
  const done = blooms.filter((b) => prefs.readIds.includes(b.id)).length;
  const total = blooms.length;
  const progress = total ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const readMins = Math.max(3, total);
  const [greet, setGreet] = useState("Hello");
  useEffect(() => setGreet(computeGreeting()), []);

  return (
    <div className="px-5 pt-6 pb-8 max-w-md mx-auto">
      {/* greeting */}
      <div className="flex items-start justify-between gap-3 mb-5">
        <div className="flex-1">
          <p className="text-sm text-muted-foreground">
            {greet} <Sparkles />
          </p>
          <h1 className="text-[26px] font-semibold leading-snug mt-1">
            I found a few things
            <br />
            worth knowing today.
          </h1>
        </div>
        <Lumi size={72} mood="happy" />
      </div>

      {feedStatus === "loading" && (
        <p role="status" className="text-sm text-muted-foreground mb-4">
          Gathering today’s news…
        </p>
      )}
      {feedStatus === "demo" && (
        <div className="glass rounded-2xl p-3 mb-4 text-sm text-muted-foreground">
          {isSampleRelease ? (
            "Preview · discover sample learning cards. Live news and AI are disabled in this release."
          ) : (
            <>
              Live news is unavailable. These are sample discoveries, not today's headlines.{" "}
              <button
                disabled={!online}
                onClick={refreshFeed}
                className="text-primary underline disabled:opacity-50"
              >
                {online ? "Try again" : "Reconnect to refresh"}
              </button>
            </>
          )}
        </div>
      )}
      {feedStatus === "live" && (
        <p className="text-xs text-muted-foreground mb-3">
          Recent GNews headlines · free feed may be delayed 12 hours or more. Check source dates.
        </p>
      )}
      {/* progress card */}
      <div className="glass rounded-3xl p-5 mb-4">
        <div className="flex items-center justify-between mb-2.5">
          <div className="text-sm font-medium">Today's Blooms</div>
          <div className="text-xs text-muted-foreground">~{readMins} min read</div>
        </div>
        <div className="h-1.5 rounded-full bg-foreground/8 overflow-hidden">
          <div
            className="h-full grad-primary transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="text-xl tracking-[0.2em]">
            {Array.from({ length: total }).map((_, i) => (
              <span key={i}>{i < done ? "🌸" : "🤍"}</span>
            ))}
          </div>
          <div className="text-xs text-muted-foreground">
            {done} of {total} discoveries
          </div>
        </div>
      </div>

      <button
        disabled={feedStatus === "loading" || total === 0}
        onClick={() =>
          navigate({
            to: "/bloom",
            search: {
              bloomId: blooms.find((b) => !prefs.readIds.includes(b.id))?.id ?? blooms[0]?.id,
              mode: "today",
            },
          })
        }
        className="w-full grad-primary text-primary-foreground rounded-3xl py-4 font-semibold shadow-soft mb-6 active:scale-[0.98] transition"
      >
        {done === 0
          ? "Start Today's Bloom ✨"
          : done >= total
            ? "Revisit today's Blooms"
            : "Continue blooming ✨"}
      </button>

      {feedStatus !== "loading" && (
        <>
          <div className="mb-3 text-sm font-semibold text-muted-foreground">
            Recommended for you
          </div>
          <div className="space-y-2.5">
            {blooms.slice(0, 2).map((b) => (
              <BloomPreviewCard key={b.id} bloom={b} />
            ))}
          </div>
          {blooms.length > 2 && (
            <>
              <div className="mt-6 mb-3 text-sm font-semibold text-muted-foreground">
                Explore more
              </div>
              <div className="space-y-2.5">
                {blooms.slice(2).map((b) => (
                  <BloomPreviewCard key={b.id} bloom={b} />
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
