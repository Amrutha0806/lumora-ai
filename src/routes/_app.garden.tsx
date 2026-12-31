import { createFileRoute } from "@tanstack/react-router";
import { useLumora } from "@/lib/lumora-store";
import { BloomPreviewCard } from "@/components/BloomPreviewCard";
import { Lumi } from "@/components/Lumi";

export const Route = createFileRoute("/_app/garden")({
  component: Garden,
});

const PLANTS = [
  { name: "AI", key: "ai", plant: "Neural tree", stages: ["🌰", "🌱", "🌿", "🌳"] },
  { name: "Science", key: "science", plant: "Crystal flower", stages: ["💎", "🌱", "🌷", "💐"] },
  { name: "Business", key: "business", plant: "Golden oak", stages: ["🌰", "🍀", "🌿", "🌳"] },
  { name: "Technology", key: "technology", plant: "Neon vine", stages: ["🫘", "🌱", "🌿", "🪴"] },
  { name: "Career", key: "career", plant: "Wisdom bamboo", stages: ["🌰", "🌱", "🎋", "🎍"] },
  { name: "World", key: "world", plant: "Globe evergreen", stages: ["🌰", "🌱", "🌲", "🌲"] },
  { name: "Local", key: "local", plant: "Banyan", stages: ["🫘", "🌱", "🌿", "🌳"] },
] as const;
const STAGES = ["Seed", "Sprout", "Growing", "Flourishing"];

function Garden() {
  const { prefs, saved, blooms } = useLumora();
  const done = blooms.filter((b) => prefs.readIds.includes(b.id)).length;
  return (
    <div className="px-5 pt-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-semibold">Your Knowledge Forest 🌱</h1>
          <p className="text-sm text-muted-foreground">
            Discover, read and save to grow your plants.
          </p>
        </div>
        <Lumi size={56} />
      </div>

      {/* streak + completed */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <div className="glass rounded-3xl p-4">
          <div className="text-xs text-muted-foreground">Streak</div>
          <div className="text-2xl font-semibold">{prefs.streak} 🔥</div>
        </div>
        <div className="glass rounded-3xl p-4">
          <div className="text-xs text-muted-foreground">Today</div>
          <div className="text-2xl font-semibold">
            {done}/{blooms.length} 🌸
          </div>
        </div>
      </div>

      <div className="glass rounded-3xl p-5 mb-5">
        <div className="font-semibold mb-1">Your curiosity plants</div>
        <p className="text-xs text-muted-foreground mb-4">
          Each topic grows independently with your engagement, not a measure of mastery.
        </p>
        <div className="grid grid-cols-2 gap-3">
          {PLANTS.map((p) => {
            const points = prefs.interests[p.key] ?? 0;
            const stage = points >= 60 ? 3 : points >= 25 ? 2 : points >= 5 ? 1 : 0;
            return (
              <div key={p.key} className="glass-strong rounded-2xl p-3 text-center">
                <div className="text-4xl mb-1" aria-hidden="true">
                  {p.stages[stage]}
                </div>
                <div className="text-sm font-semibold">{p.name}</div>
                <div className="text-xs text-muted-foreground">{p.plant}</div>
                <div className="text-xs mt-1 text-primary">
                  {STAGES[stage]} · {points} pts
                </div>
                <div className="h-1 rounded-full bg-foreground/10 mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-full grad-primary transition-all"
                    style={{ width: Math.min(100, (points / 60) * 100) + "%" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {/* saved */}
      <div className="text-sm font-semibold mb-2">Saved blooms</div>

      {saved.length === 0 ? (
        <div className="glass rounded-3xl p-6 text-center text-muted-foreground">
          Tap ✨ on any bloom to plant it here.
        </div>
      ) : (
        <div className="space-y-2.5">
          {saved.map((b) => (
            <BloomPreviewCard key={b.id} bloom={b} mode="saved" />
          ))}
        </div>
      )}
    </div>
  );
}
