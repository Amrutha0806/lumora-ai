import { cn } from "@/lib/utils";

interface LumiProps {
  size?: number;
  className?: string;
  mood?: "idle" | "thinking" | "happy" | "calm";
}

/**
 * Lumi — a tiny wisdom spirit.
 * Not a robot, human, animal, or cartoon mascot. A small glowing presence:
 * soft aura, a quiet flame-like core, gentle eyes, and a leaf — a hint of
 * knowledge-and-nature. Palette-aware via CSS vars.
 */
export function Lumi({ size = 96, className, mood = "idle" }: LumiProps) {
  const animClass =
    mood === "thinking" ? "animate-breathe"
    : mood === "calm" ? ""
    : "animate-float";

  // Eye shapes per mood — closed for thinking, soft arcs for calm, gentle dots otherwise.
  const eyeY = 64;
  const renderEyes = () => {
    if (mood === "thinking") {
      return (
        <g stroke="var(--color-foreground)" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.75">
          <path d={`M46 ${eyeY} q4 -3 8 0`} />
          <path d={`M66 ${eyeY} q4 -3 8 0`} />
        </g>
      );
    }
    if (mood === "calm") {
      return (
        <g fill="var(--color-foreground)" opacity="0.7">
          <ellipse cx="50" cy={eyeY} rx="1.6" ry="1.6" />
          <ellipse cx="70" cy={eyeY} rx="1.6" ry="1.6" />
        </g>
      );
    }
    return (
      <g fill="var(--color-foreground)">
        <ellipse cx="50" cy={eyeY} rx="2" ry={mood === "happy" ? 2.4 : 2.6} />
        <ellipse cx="70" cy={eyeY} rx="2" ry={mood === "happy" ? 2.4 : 2.6} />
        {/* tiny shine */}
        <circle cx="50.8" cy={eyeY - 0.8} r="0.5" fill="white" />
        <circle cx="70.8" cy={eyeY - 0.8} r="0.5" fill="white" />
      </g>
    );
  };

  const mouth =
    mood === "happy" ? "M54 73 Q60 79 66 73"
    : mood === "calm" ? "M55 74 L65 74"
    : "M55 73 Q60 76 65 73";

  return (
    <div
      className={cn("relative inline-block", animClass, className)}
      style={{ width: size, height: size }}
      aria-label="Lumi"
    >
      <svg viewBox="0 0 120 120" width={size} height={size}>
        <defs>
          <radialGradient id="lumiAura" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="var(--color-gold)" stopOpacity="0.55" />
            <stop offset="55%" stopColor="var(--color-primary)" stopOpacity="0.25" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="lumiBody" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stopColor="white" stopOpacity="0.98" />
            <stop offset="55%" stopColor="var(--color-card)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0.45" />
          </radialGradient>
          <radialGradient id="lumiCore" cx="50%" cy="55%" r="35%">
            <stop offset="0%" stopColor="var(--color-gold)" stopOpacity="0.9" />
            <stop offset="100%" stopColor="var(--color-gold)" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* outer aura — softer for calm, brighter for happy/thinking */}
        <circle
          cx="60" cy="60" r="56"
          fill="url(#lumiAura)"
          opacity={mood === "calm" ? 0.35 : mood === "thinking" ? 0.85 : 0.6}
        />

        {/* spirit body — softly teardrop, never head-shaped */}
        <path
          d="M60 24
             C 82 28, 94 46, 94 66
             C 94 86, 78 98, 60 98
             C 42 98, 26 86, 26 66
             C 26 46, 38 28, 60 24 Z"
          fill="url(#lumiBody)"
        />

        {/* inner warm core */}
        <ellipse cx="60" cy="68" rx="22" ry="20" fill="url(#lumiCore)" opacity={mood === "thinking" ? 0.9 : 0.6} />

        {/* tiny leaf — knowledge + nature */}
        <g>
          <path
            d="M60 22 C 70 14, 84 18, 82 30 C 74 28, 66 26, 60 30 Z"
            fill="var(--color-leaf)" opacity="0.9"
          />
          <path d="M62 24 Q 72 22, 80 28" stroke="var(--color-foreground)" strokeOpacity="0.18" strokeWidth="0.8" fill="none" />
        </g>

        {/* face */}
        {renderEyes()}
        {/* blush — gentler */}
        <circle cx="46" cy="71" r="2.4" fill="var(--color-petal)" opacity="0.55" />
        <circle cx="74" cy="71" r="2.4" fill="var(--color-petal)" opacity="0.55" />
        {/* mouth */}
        <path d={mouth} stroke="var(--color-foreground)" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.8" />

        {/* floating idea sparkles — only when thinking or happy */}
        {(mood === "thinking" || mood === "happy") && (
          <g fill="var(--color-gold)">
            <path d="M22 36 l1.6 3.2 l3.2 1.6 l-3.2 1.6 l-1.6 3.2 l-1.6 -3.2 l-3.2 -1.6 l3.2 -1.6 z" className="animate-sparkle" />
            <path d="M98 50 l1.2 2.4 l2.4 1.2 l-2.4 1.2 l-1.2 2.4 l-1.2 -2.4 l-2.4 -1.2 l2.4 -1.2 z" className="animate-sparkle" style={{ animationDelay: "0.6s" }} />
            {mood === "thinking" && (
              <>
                <circle cx="28" cy="22" r="1.6" className="animate-sparkle" style={{ animationDelay: "0.3s" }} />
                <circle cx="96" cy="30" r="1.2" className="animate-sparkle" style={{ animationDelay: "0.9s" }} />
                <circle cx="100" cy="78" r="1.4" className="animate-sparkle" style={{ animationDelay: "1.2s" }} />
              </>
            )}
          </g>
        )}
      </svg>
    </div>
  );
}

export function Sparkles({ className }: { className?: string }) {
  return <span className={cn("text-gold", className)}>✨</span>;
}
