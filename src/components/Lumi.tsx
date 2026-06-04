import { cn } from "@/lib/utils";

interface LumiProps {
  size?: number;
  className?: string;
  /**
   * Lumi's emotional states:
   * - idle: gentle smile, calm golden glow, floats softly
   * - thinking: eyes closed, stronger glow, knowledge orb activates, ideas float
   * - happy: brighter expression, sparkle bursts (excited discoveries)
   * - calm: serious / minimal — for important or sensitive moments
   */
  mood?: "idle" | "thinking" | "happy" | "calm";
}

/**
 * Lumi — a tiny wisdom spirit.
 *
 * Not a robot, animal, human, or simple blob mascot. A small magical
 * knowledge spirit with a pearl/cream body, warm golden aura, a tiny floating
 * book of light, and soft moon/star details — Lumora's signature presence.
 */
export function Lumi({ size = 96, className, mood = "idle" }: LumiProps) {
  const animClass =
    mood === "thinking" ? "animate-breathe"
    : mood === "calm" ? ""
    : "animate-float";

  const auraOpacity =
    mood === "thinking" ? 0.95
    : mood === "happy" ? 0.85
    : mood === "calm" ? 0.45
    : 0.65;

  // Eyes — gentle wise expression
  const eyeY = 64;
  const renderEyes = () => {
    if (mood === "thinking") {
      // closed, peaceful — long lashes hint at deep thought
      return (
        <g stroke="var(--color-foreground)" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.78">
          <path d={`M46 ${eyeY} q4 -3 8 0`} />
          <path d={`M66 ${eyeY} q4 -3 8 0`} />
        </g>
      );
    }
    if (mood === "calm") {
      // small soft dots — minimal, serious-but-kind
      return (
        <g fill="var(--color-foreground)" opacity="0.75">
          <ellipse cx="50" cy={eyeY} rx="1.5" ry="1.8" />
          <ellipse cx="70" cy={eyeY} rx="1.5" ry="1.8" />
        </g>
      );
    }
    // idle / happy — soft almond eyes with warm shine
    const ry = mood === "happy" ? 2.3 : 2.6;
    return (
      <g>
        <ellipse cx="50" cy={eyeY} rx="2" ry={ry} fill="var(--color-foreground)" />
        <ellipse cx="70" cy={eyeY} rx="2" ry={ry} fill="var(--color-foreground)" />
        {/* golden shine — wisdom in the eyes */}
        <circle cx="50.7" cy={eyeY - 0.9} r="0.6" fill="var(--color-gold)" />
        <circle cx="70.7" cy={eyeY - 0.9} r="0.6" fill="var(--color-gold)" />
        <circle cx="50.8" cy={eyeY - 0.8} r="0.3" fill="white" />
        <circle cx="70.8" cy={eyeY - 0.8} r="0.3" fill="white" />
      </g>
    );
  };

  const mouth =
    mood === "happy" ? "M54 73 Q60 79 66 73"
    : mood === "calm" ? "M56 74 L64 74"
    : "M55 73 Q60 76 65 73"; // gentle wise smile

  return (
    <div
      className={cn("relative inline-block", animClass, className)}
      style={{ width: size, height: size }}
      aria-label="Lumi, a wisdom spirit"
    >
      <svg viewBox="0 0 120 120" width={size} height={size}>
        <defs>
          {/* outer warm gold aura */}
          <radialGradient id="lumiAura" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor="var(--color-gold)" stopOpacity="0.7" />
            <stop offset="55%" stopColor="var(--color-gold)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--color-gold)" stopOpacity="0" />
          </radialGradient>

          {/* pearl / cream body with soft gold underglow */}
          <radialGradient id="lumiBody" cx="50%" cy="42%" r="70%">
            <stop offset="0%" stopColor="#fffdf6" stopOpacity="1" />
            <stop offset="55%" stopColor="#fbf3e0" stopOpacity="0.98" />
            <stop offset="100%" stopColor="var(--color-gold)" stopOpacity="0.55" />
          </radialGradient>

          {/* inner warm wisdom core */}
          <radialGradient id="lumiCore" cx="50%" cy="60%" r="40%">
            <stop offset="0%" stopColor="var(--color-gold)" stopOpacity="0.85" />
            <stop offset="100%" stopColor="var(--color-gold)" stopOpacity="0" />
          </radialGradient>

          {/* knowledge orb — glowing little sun of ideas */}
          <radialGradient id="lumiOrb" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fffaf0" stopOpacity="1" />
            <stop offset="60%" stopColor="var(--color-gold)" stopOpacity="0.85" />
            <stop offset="100%" stopColor="var(--color-gold)" stopOpacity="0" />
          </radialGradient>

          {/* subtle gold rim for highlights */}
          <linearGradient id="lumiRim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="white" stopOpacity="0.9" />
            <stop offset="100%" stopColor="var(--color-gold)" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        {/* outer aura */}
        <circle cx="60" cy="62" r="58" fill="url(#lumiAura)" opacity={auraOpacity} />

        {/* secondary halo ring — soft wisdom band */}
        <circle
          cx="60" cy="62" r="44"
          fill="none"
          stroke="var(--color-gold)"
          strokeOpacity={mood === "thinking" ? 0.35 : 0.18}
          strokeWidth="0.6"
        />

        {/* tiny moon — Lumora signature */}
        <g opacity="0.85">
          <path
            d="M22 30 a6 6 0 1 0 5 9 a5 5 0 1 1 -5 -9 z"
            fill="var(--color-gold)"
            opacity="0.75"
          />
        </g>

        {/* tiny stars scattered around */}
        <g fill="var(--color-gold)" opacity="0.7">
          <path d="M100 26 l0.9 1.8 l1.8 0.9 l-1.8 0.9 l-0.9 1.8 l-0.9 -1.8 l-1.8 -0.9 l1.8 -0.9 z" />
          <circle cx="108" cy="58" r="1" />
          <circle cx="14" cy="74" r="0.9" />
          <path d="M104 92 l0.7 1.4 l1.4 0.7 l-1.4 0.7 l-0.7 1.4 l-0.7 -1.4 l-1.4 -0.7 l1.4 -0.7 z" opacity="0.6" />
        </g>

        {/* spirit body — softly teardrop, pearl/cream */}
        <path
          d="M60 26
             C 82 30, 94 48, 94 66
             C 94 86, 78 98, 60 98
             C 42 98, 26 86, 26 66
             C 26 48, 38 30, 60 26 Z"
          fill="url(#lumiBody)"
          stroke="url(#lumiRim)"
          strokeWidth="0.6"
        />

        {/* inner warm core */}
        <ellipse
          cx="60" cy="70" rx="24" ry="22"
          fill="url(#lumiCore)"
          opacity={mood === "thinking" ? 0.95 : mood === "happy" ? 0.75 : 0.6}
        />

        {/* top highlight — pearl sheen */}
        <ellipse cx="52" cy="42" rx="10" ry="5" fill="white" opacity="0.55" />

        {/* face */}
        {renderEyes()}
        {/* gentle blush — warm gold-pink */}
        <circle cx="46" cy="71" r="2.4" fill="var(--color-gold)" opacity="0.35" />
        <circle cx="74" cy="71" r="2.4" fill="var(--color-gold)" opacity="0.35" />
        {/* mouth — gentle wise smile */}
        <path d={mouth} stroke="var(--color-foreground)" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.78" />

        {/* Knowledge element — tiny floating book of light beside Lumi */}
        {mood === "thinking" ? (
          // book activates: glowing orb of pages
          <g className="animate-float" style={{ transformOrigin: "90px 50px" }}>
            <circle cx="92" cy="48" r="8" fill="url(#lumiOrb)" opacity="0.9" />
            <circle cx="92" cy="48" r="3.6" fill="#fffaf0" opacity="0.95" />
            {/* page lines radiating */}
            <g stroke="var(--color-gold)" strokeWidth="0.6" strokeLinecap="round" opacity="0.7">
              <path d="M92 40 v-3" />
              <path d="M92 56 v3" />
              <path d="M84 48 h-3" />
              <path d="M100 48 h3" />
            </g>
          </g>
        ) : (
          // resting book — tiny closed tome
          <g opacity={mood === "calm" ? 0.7 : 0.92}>
            <rect x="86" y="44" width="10" height="8" rx="1.2" fill="var(--color-gold)" opacity="0.85" />
            <rect x="86" y="44" width="10" height="8" rx="1.2" fill="url(#lumiRim)" opacity="0.4" />
            <path d="M91 44 v8" stroke="#fffaf0" strokeWidth="0.7" opacity="0.9" />
            {/* tiny page edge */}
            <path d="M86.6 45.5 h8.8" stroke="white" strokeWidth="0.4" opacity="0.6" />
          </g>
        )}

        {/* floating idea sparkles — thinking & happy */}
        {(mood === "thinking" || mood === "happy") && (
          <g fill="var(--color-gold)">
            <path
              d="M22 50 l1.4 2.8 l2.8 1.4 l-2.8 1.4 l-1.4 2.8 l-1.4 -2.8 l-2.8 -1.4 l2.8 -1.4 z"
              className="animate-sparkle"
            />
            <path
              d="M30 96 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z"
              className="animate-sparkle"
              style={{ animationDelay: "0.6s" }}
            />
            {mood === "thinking" && (
              <>
                <circle cx="78" cy="22" r="1.4" className="animate-sparkle" style={{ animationDelay: "0.3s" }} />
                <circle cx="100" cy="78" r="1.2" className="animate-sparkle" style={{ animationDelay: "0.9s" }} />
                <circle cx="40" cy="20" r="1" className="animate-sparkle" style={{ animationDelay: "1.2s" }} />
              </>
            )}
            {mood === "happy" && (
              <path
                d="M96 88 l1.2 2.4 l2.4 1.2 l-2.4 1.2 l-1.2 2.4 l-1.2 -2.4 l-2.4 -1.2 l2.4 -1.2 z"
                className="animate-sparkle"
                style={{ animationDelay: "0.4s" }}
              />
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
