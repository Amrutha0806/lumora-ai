import { Link } from "@tanstack/react-router";
import type { Bloom } from "@/lib/blooms";

export function BloomPreviewCard({
  bloom,
  mode = "today",
  details = false,
  category,
}: {
  bloom: Bloom;
  mode?: "today" | "explore" | "saved";
  details?: boolean;
  category?: Bloom["category"];
}) {
  return (
    <Link
      to="/bloom"
      search={{ bloomId: bloom.id, mode, category }}
      className="glass rounded-2xl p-3.5 flex items-center gap-3 active:scale-[0.99] transition"
    >
      <div className="h-11 w-11 rounded-2xl grid place-items-center text-xl grad-primary text-primary-foreground shrink-0">
        {bloom.emoji}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
          {bloom.category}
        </div>
        <div className={details ? "text-sm font-medium" : "text-sm font-medium truncate"}>
          {bloom.title}
        </div>
        {details && (
          <div className="text-sm text-muted-foreground mt-1 line-clamp-2">{bloom.short}</div>
        )}
      </div>
      <span className="text-muted-foreground" aria-hidden="true">
        →
      </span>
    </Link>
  );
}
