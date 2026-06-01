import { cn } from "@/lib/utils";

interface LumiProps {
  size?: number;
  className?: string;
  mood?: "idle" | "thinking" | "happy";
}

/** Lumi — a tiny magical wisdom spirit. SVG, palette-aware via currentColor & vars. */
export function Lumi({ size = 96, className, mood = "idle" }: LumiProps) {
  return (
    <div
      className={cn("relative inline-block", mood === "thinking" ? "animate-breathe" : "animate-float", className)}
      style={{ width: size, height: size }}
      aria-label="Lumi"
    >
      <svg viewBox="0 0 120 120" width={size} height={size}>
        <defs>
          <radialGradient id="lumiBody" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.9" />
            <stop offset="60%" stopColor="var(--color-accent)" stopOpacity="0.6" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="lumiCore" cx="50%" cy="45%" r="40%">
            <stop offset="0%" stopColor="white" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--color-gold)" stopOpacity="0.85" />
          </radialGradient>
        </defs>
        {/* aura */}
        <circle cx="60" cy="60" r="54" fill="url(#lumiBody)" opacity="0.55" />
        {/* body */}
        <ellipse cx="60" cy="62" rx="32" ry="34" fill="url(#lumiCore)" />
        {/* leaf hat */}
        <path d="M60 22 C 70 14, 86 18, 84 32 C 76 30, 66 28, 60 32 Z" fill="var(--color-leaf)" opacity="0.9" />
        <path d="M60 22 C 68 20, 74 26, 72 32" stroke="var(--color-foreground)" strokeOpacity="0.15" strokeWidth="1" fill="none" />
        {/* eyes */}
        <g fill="var(--color-foreground)">
          <ellipse cx="50" cy="62" rx="2.4" ry={mood === "thinking" ? 0.6 : 3} />
          <ellipse cx="70" cy="62" rx="2.4" ry={mood === "thinking" ? 0.6 : 3} />
        </g>
        {/* blush */}
        <circle cx="46" cy="70" r="3" fill="var(--color-petal)" opacity="0.6" />
        <circle cx="74" cy="70" r="3" fill="var(--color-petal)" opacity="0.6" />
        {/* smile */}
        <path d={mood === "happy" ? "M54 74 Q60 82 66 74" : "M55 75 Q60 78 65 75"} stroke="var(--color-foreground)" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        {/* sparkles */}
        <g fill="var(--color-gold)">
          <path d="M20 30 l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2 l4 -2 z" className="animate-sparkle" />
          <path d="M100 50 l1.5 3 l3 1.5 l-3 1.5 l-1.5 3 l-1.5 -3 l-3 -1.5 l3 -1.5 z" className="animate-sparkle" style={{ animationDelay: "0.6s" }} />
          <path d="M96 90 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z" className="animate-sparkle" style={{ animationDelay: "1.2s" }} />
        </g>
      </svg>
    </div>
  );
}

export function Sparkles({ className }: { className?: string }) {
  return <span className={cn("text-gold", className)}>✨</span>;
}
