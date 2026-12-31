import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

const TABS = [
  { to: "/today", label: "Today", icon: "🌸" },
  { to: "/lumi", label: "Lumi", icon: "✨" },
  { to: "/explore", label: "Explore", icon: "🌎" },
  { to: "/garden", label: "Garden", icon: "🌱" },
  { to: "/me", label: "Me", icon: "☁️" },
] as const;

export function BottomNav() {
  const { pathname, pendingPath } = useRouterState({
    select: (state) => ({
      pathname: state.resolvedLocation?.pathname ?? state.location.pathname,
      pendingPath: state.isLoading ? state.location.pathname : null,
    }),
  });
  return (
    <nav aria-label="Main navigation" className="app-nav shrink-0 z-40 safe-bottom px-3 pt-2">
      <div className="glass-strong rounded-3xl mx-auto max-w-md flex items-center justify-around px-2 py-1.5 shadow-soft">
        {TABS.map((t) => {
          const active = pathname === t.to || pathname.startsWith(t.to + "/");
          const pending = !active && pendingPath === t.to;
          return (
            <Link
              key={t.to}
              to={t.to}
              onClick={() => {
                if (!active) return;
                document.getElementById("app-scroll")?.scrollTo({ top: 0, behavior: "instant" });
              }}
              aria-current={active ? "page" : undefined}
              aria-busy={pending || undefined}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-2xl px-3 py-1.5 min-w-0 flex-1 transition-colors active:scale-95 motion-reduce:transform-none",
                active
                  ? "bg-primary/12 text-primary scale-105"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                aria-hidden="true"
                className={cn("text-xl leading-none", pending && "animate-pulse")}
              >
                {t.icon}
              </span>
              <span className="text-[10px] font-medium tracking-wide">{t.label}</span>
              {pending && (
                <span role="status" className="sr-only">
                  Opening {t.label}…
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
