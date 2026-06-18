import { createFileRoute, Link } from "@tanstack/react-router";
import { useLumora } from "@/lib/lumora-store";
import { TODAY_BLOOMS } from "@/lib/blooms";
import { Lumi } from "@/components/Lumi";

export const Route = createFileRoute("/_app/garden")({
  component: Garden,
});

const SEEDS = ["🌱", "🌿", "🌸", "🌼", "🍀", "🌻"];


function Garden() {
  const { prefs } = useLumora();
  const interests = [
  { name: "AI", grown: prefs.interests.ai },
  { name: "Science", grown: prefs.interests.science },
  { name: "Business", grown: prefs.interests.business },
  { name: "Technology", grown: prefs.interests.technology },
  { name: "Career", grown: prefs.interests.career },
  { name: "World", grown: prefs.interests.world },
];
  const saved = TODAY_BLOOMS.filter((b) => prefs.savedBlooms.includes(b.id));
  const month = new Date().toLocaleString("en", { month: "long" });

  return (
    <div className="px-5 pt-6 max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-semibold">Your garden 🌱</h1>
          <p className="text-sm text-muted-foreground">Every bloom you read plants a seed.</p>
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
          <div className="text-2xl font-semibold">{prefs.completedToday}/{TODAY_BLOOMS.length} 🌸</div>
        </div>
      </div>

      {/* monthly reflection */}
      <div className="glass rounded-3xl p-5 mb-5 overflow-hidden relative">
        <div className="absolute -top-6 -right-6 text-7xl opacity-15">🌳</div>
        <div className="text-xs uppercase tracking-wider text-muted-foreground">This month in {month}</div>
        <div className="font-semibold mt-1 mb-3">Your curiosity is taking shape</div>
        <div className="flex flex-wrap gap-3">
          {interests.map((i, idx) => (
            <div key={i.name} className="flex items-center gap-2 glass-strong rounded-full px-3 py-1.5 text-sm">
              <span className="text-lg">{SEEDS[idx % SEEDS.length]}</span>
              <span className="font-medium">{i.name}</span>
              <span className="text-xs text-muted-foreground">{i.grown}%</span>
            </div>
          ))}
        </div>
      </div>

            {/* saved */}
      <div className="text-sm font-semibold mb-2">
        Saved blooms
      </div>

      {saved.length === 0 ? (
        <div className="glass rounded-3xl p-6 text-center text-muted-foreground">
          Tap ✨ on any bloom to plant it here.
        </div>
      ) : (
        <div className="space-y-2.5">
          {saved.map((b, index) => (
            <Link
              key={b.id}
              to="/bloom"
              search={{ start: index }}
              className="glass rounded-2xl p-4 flex items-center gap-3"
            >
              <div className="text-2xl">{b.emoji}</div>

              <div className="min-w-0 flex-1">
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  {b.category}
                </div>

                <div className="text-sm font-medium truncate">
                  {b.title}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
