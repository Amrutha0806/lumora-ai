import { cn } from "@/lib/utils";

interface LumiProps {
  size?: number;
  className?: string;
  /**
   * Lumi's emotional states:
   * - idle / normal: holding book calmly, soft golden glow
   * - thinking: eyes closed, book glowing brighter, ideas/sparkles floating
   * - happy / excited: bright eyes, brighter aura, sparkle bursts
   * - calm / serious: minimal glow, soft expression
   */
  mood?: "idle" | "thinking" | "happy" | "calm";
}

/**
 * Lumi — a tiny golden wisdom spirit.
 *
 * Inspired by the Lumora reference: a pearl-cream ghostly spirit with a small
 * curl on top, large dark expressive eyes, a starry midnight cloak, and a
 * tiny glowing book of knowledge. A guardian of curiosity, gathering
 * knowledge from around the world.
 */
export function Lumi({ size = 96, className, mood = "idle" }: LumiProps) {
  const animClass =
    mood === "thinking" ? "animate-breathe"
    : mood === "calm" ? ""
    : "animate-float";

  const auraOpacity =
    mood === "thinking" ? 0.95
    : mood === "happy" ? 0.9
    : mood === "calm" ? 0.4
    : 0.7;

  const eyeY = 58;

  const renderEyes = () => {
    if (mood === "thinking") {
      // closed peaceful eyes with soft lashes
      return (
        <g stroke="#1a1208" strokeWidth="2" strokeLinecap="round" fill="none">
          <path d={`M44 ${eyeY} q5 -4 10 0`} />
          <path d={`M66 ${eyeY} q5 -4 10 0`} />
        </g>
      );
    }
    if (mood === "calm") {
      return (
        <g fill="#1a1208">
          <ellipse cx="49" cy={eyeY} rx="2" ry="2.4" />
          <ellipse cx="71" cy={eyeY} rx="2" ry="2.4" />
        </g>
      );
    }
    // idle / happy — large round expressive dark eyes
    const ry = mood === "happy" ? 5 : 5.5;
    const rx = mood === "happy" ? 4.2 : 4.5;
    return (
      <g>
        {/* eye whites — almost none, dark eyes dominate (chibi reference) */}
        <ellipse cx="49" cy={eyeY} rx={rx} ry={ry} fill="#1a1208" />
        <ellipse cx="71" cy={eyeY} rx={rx} ry={ry} fill="#1a1208" />
        {/* warm golden inner ring */}
        <ellipse cx="49.5" cy={eyeY + 0.5} rx={rx - 1.4} ry={ry - 1.6} fill="#7a4a18" opacity="0.55" />
        <ellipse cx="71.5" cy={eyeY + 0.5} rx={rx - 1.4} ry={ry - 1.6} fill="#7a4a18" opacity="0.55" />
        {/* big white shine */}
        <circle cx="50.5" cy={eyeY - 2} r="1.5" fill="white" />
        <circle cx="72.5" cy={eyeY - 2} r="1.5" fill="white" />
        {/* tiny lower sparkle */}
        <circle cx="48" cy={eyeY + 2.5} r="0.7" fill="white" opacity="0.85" />
        <circle cx="70" cy={eyeY + 2.5} r="0.7" fill="white" opacity="0.85" />
      </g>
    );
  };

  const mouth =
    mood === "happy" ? "M55 68 Q60 73 65 68"
    : mood === "calm" ? "M57 69 L63 69"
    : "M56 68 Q60 70.5 64 68";

  return (
    <div
      className={cn("relative inline-block", animClass, className)}
      style={{ width: size, height: size }}
      aria-label="Lumi, a tiny golden wisdom spirit"
    >
      <svg viewBox="0 0 120 120" width={size} height={size}>
        <defs>
          {/* warm golden aura */}
          <radialGradient id="lumiAura" cx="50%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#ffd97a" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#f4b942" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#f4b942" stopOpacity="0" />
          </radialGradient>

          {/* pearl/cream spirit body */}
          <radialGradient id="lumiBody" cx="45%" cy="38%" r="75%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
            <stop offset="55%" stopColor="#fdf3d8" stopOpacity="1" />
            <stop offset="100%" stopColor="#e6c890" stopOpacity="1" />
          </radialGradient>

          {/* midnight starry cloak */}
          <linearGradient id="lumiCloak" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3b3f8f" />
            <stop offset="60%" stopColor="#272a6b" />
            <stop offset="100%" stopColor="#1a1c4a" />
          </linearGradient>

          {/* glowing book */}
          <radialGradient id="lumiBook" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#fff7d6" />
            <stop offset="60%" stopColor="#f4b942" />
            <stop offset="100%" stopColor="#a06a14" />
          </radialGradient>

          <radialGradient id="lumiBookGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff3b0" stopOpacity="1" />
            <stop offset="100%" stopColor="#ffd97a" stopOpacity="0" />
          </radialGradient>

          {/* golden outline */}
          <linearGradient id="lumiOutline" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffe89a" />
            <stop offset="100%" stopColor="#c98a1e" />
          </linearGradient>
        </defs>

        {/* outer warm aura */}
        <circle cx="60" cy="62" r="58" fill="url(#lumiAura)" opacity={auraOpacity} />

        {/* subtle halo ring */}
        <circle
          cx="60" cy="62" r="46"
          fill="none"
          stroke="#f4b942"
          strokeOpacity={mood === "thinking" ? 0.4 : mood === "happy" ? 0.32 : 0.18}
          strokeWidth="0.8"
        />

        {/* tiny moon — top left */}
        <g opacity="0.9">
          <path
            d="M18 28 a6 6 0 1 0 5 9 a5 5 0 1 1 -5 -9 z"
            fill="#f4b942"
          />
        </g>

        {/* scattered stars */}
        <g fill="#ffd97a">
          <path d="M102 22 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z" opacity="0.9" />
          <circle cx="108" cy="56" r="1.1" opacity="0.85" />
          <circle cx="14" cy="78" r="1" opacity="0.8" />
          <path d="M104 96 l0.8 1.6 l1.6 0.8 l-1.6 0.8 l-0.8 1.6 l-0.8 -1.6 l-1.6 -0.8 l1.6 -0.8 z" opacity="0.7" />
          <circle cx="100" cy="40" r="0.8" opacity="0.7" />
        </g>

        {/* === SPIRIT BODY === */}
        {/* main teardrop body with tiny curl on top */}
        <path
          d="M60 22
             C 64 18, 70 20, 68 26
             C 67 29, 64 30, 62 30
             C 82 32, 92 50, 92 68
             C 92 86, 78 96, 60 96
             C 42 96, 28 86, 28 68
             C 28 48, 40 30, 60 30 Z"
          fill="url(#lumiBody)"
          stroke="url(#lumiOutline)"
          strokeWidth="1.6"
        />

        {/* small forehead sparkle/gem — wisdom mark */}
        <g>
          <path
            d="M60 42 l1.2 2.6 l2.6 1.2 l-2.6 1.2 l-1.2 2.6 l-1.2 -2.6 l-2.6 -1.2 l2.6 -1.2 z"
            fill="#f4b942"
            opacity="0.95"
          />
        </g>

        {/* pearl sheen highlight */}
        <ellipse cx="48" cy="40" rx="9" ry="4.5" fill="white" opacity="0.55" />

        {/* === CLOAK === */}
        {/* starry midnight cloak draped over shoulders */}
        <path
          d="M30 70
             Q 30 92, 60 96
             Q 90 92, 90 70
             Q 86 78, 78 80
             Q 70 88, 60 88
             Q 50 88, 42 80
             Q 34 78, 30 70 Z"
          fill="url(#lumiCloak)"
          stroke="url(#lumiOutline)"
          strokeWidth="1"
        />
        {/* cloak collar wrap */}
        <path
          d="M40 70 Q 60 78, 80 70"
          fill="none"
          stroke="#f4b942"
          strokeWidth="1.2"
          opacity="0.7"
        />
        {/* tiny stars on cloak */}
        <g fill="#ffe89a" opacity="0.95">
          <circle cx="44" cy="82" r="0.9" />
          <circle cx="52" cy="88" r="0.7" />
          <circle cx="68" cy="86" r="0.8" />
          <circle cx="76" cy="82" r="0.9" />
          <path d="M60 84 l0.5 1 l1 0.5 l-1 0.5 l-0.5 1 l-0.5 -1 l-1 -0.5 l1 -0.5 z" />
        </g>

        {/* === FACE === */}
        {renderEyes()}
        {/* warm cheek blush */}
        <circle cx="44" cy={eyeY + 7} r="2.6" fill="#ffb37a" opacity="0.55" />
        <circle cx="76" cy={eyeY + 7} r="2.6" fill="#ffb37a" opacity="0.55" />
        {/* mouth */}
        <path d={mouth} stroke="#1a1208" strokeWidth="1.5" fill="none" strokeLinecap="round" />

        {/* === BOOK OF KNOWLEDGE === */}
        {/* glow behind book */}
        <circle
          cx="86" cy="76" r="12"
          fill="url(#lumiBookGlow)"
          opacity={mood === "thinking" ? 1 : mood === "happy" ? 0.85 : 0.55}
        />
        {/* book base */}
        <g>
          <path
            d="M78 72 L94 72 L94 84 L78 84 Z"
            fill="url(#lumiBook)"
            stroke="url(#lumiOutline)"
            strokeWidth="1"
          />
          {/* open pages */}
          <path
            d="M79 72 Q 86 70, 86 72 L86 84 Q 86 82, 79 84 Z"
            fill="#fffaeb"
            opacity="0.95"
          />
          <path
            d="M93 72 Q 86 70, 86 72 L86 84 Q 86 82, 93 84 Z"
            fill="#fff3d0"
            opacity="0.95"
          />
          {/* spine */}
          <path d="M86 71 L86 84" stroke="#a06a14" strokeWidth="0.8" opacity="0.7" />
          {/* page lines */}
          <g stroke="#a06a14" strokeWidth="0.4" opacity="0.55">
            <path d="M80.5 75 L84.5 75" />
            <path d="M80.5 77 L84.5 77" />
            <path d="M80.5 79 L84.5 79" />
            <path d="M87.5 75 L91.5 75" />
            <path d="M87.5 77 L91.5 77" />
            <path d="M87.5 79 L91.5 79" />
          </g>
        </g>

        {/* === MOOD SPARKLES === */}
        {(mood === "thinking" || mood === "happy") && (
          <g fill="#ffd97a">
            <path
              d="M22 56 l1.4 2.8 l2.8 1.4 l-2.8 1.4 l-1.4 2.8 l-1.4 -2.8 l-2.8 -1.4 l2.8 -1.4 z"
              className="animate-sparkle"
            />
            <path
              d="M30 100 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z"
              className="animate-sparkle"
              style={{ animationDelay: "0.6s" }}
            />
            {mood === "thinking" && (
              <>
                <circle cx="82" cy="58" r="1.4" className="animate-sparkle" style={{ animationDelay: "0.3s" }} />
                <circle cx="98" cy="68" r="1.2" className="animate-sparkle" style={{ animationDelay: "0.9s" }} />
                <circle cx="44" cy="22" r="1" className="animate-sparkle" style={{ animationDelay: "1.2s" }} />
                <path
                  d="M96 50 l0.8 1.6 l1.6 0.8 l-1.6 0.8 l-0.8 1.6 l-0.8 -1.6 l-1.6 -0.8 l1.6 -0.8 z"
                  className="animate-sparkle"
                  style={{ animationDelay: "0.5s" }}
                />
              </>
            )}
            {mood === "happy" && (
              <path
                d="M96 92 l1.2 2.4 l2.4 1.2 l-2.4 1.2 l-1.2 2.4 l-1.2 -2.4 l-2.4 -1.2 l2.4 -1.2 z"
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
