import { Link, useLocation } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/today", label: "Today", icon: "🌸" },
  { to: "/lumi", label: "Lumi", icon: "✨" },
  { to: "/explore", label: "Explore", icon: "🌎" },
  { to: "/garden", label: "Garden", icon: "🌱" },
  { to: "/me", label: "Me", icon: "☁️" },
] as const;

export function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 safe-bottom px-3 pt-2">
      <div className="glass-strong rounded-3xl mx-auto max-w-md flex items-center justify-around px-2 py-1.5 shadow-soft">
        {TABS.map((t) => {
          const active = pathname === t.to || pathname.startsWith(t.to + "/");
          return (
            <Link
              key={t.to}
              to={t.to}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 min-w-14 transition-all",
                active ? "bg-primary/12 text-primary scale-105" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="text-xl leading-none">{t.icon}</span>
              <span className="text-[10px] font-medium tracking-wide">{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
