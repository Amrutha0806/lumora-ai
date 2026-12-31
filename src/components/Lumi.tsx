import { cn } from "@/lib/utils";
import lumiImg from "@/assets/lumi-character-512.webp";

interface LumiProps {
  size?: number;
  className?: string;
  /**
   * Lumi's emotional states:
   * - idle: floating calmly, soft golden glow
   * - thinking: brighter glow, more sparkles drifting around
   * - happy: bright glow, sparkle bursts
   * - calm: minimal glow, serious tone
   */
  mood?: "idle" | "thinking" | "happy" | "calm";
}

/**
 * Lumi — a tiny golden wisdom spirit.
 * A premium magical librarian character: pearl-cream spirit body, midnight
 * starry cloak with gold trim, glowing book of knowledge, crescent moon and
 * a tiny forehead spark. Rendered as a soft 3D illustration with layered
 * golden glow.
 */
export function Lumi({ size = 96, className, mood = "idle" }: LumiProps) {
  const float =
    mood === "calm" ? "" :
    mood === "thinking" ? "animate-breathe" :
    "animate-float";

  const glowOpacity =
    mood === "thinking" ? 0.95 :
    mood === "happy" ? 0.9 :
    mood === "calm" ? 0.35 :
    0.65;

  const ringOpacity =
    mood === "thinking" ? 0.45 :
    mood === "happy" ? 0.35 :
    mood === "calm" ? 0.12 :
    0.22;

  return (
    <div
      className={cn("relative inline-block", className)}
      style={{ width: size, height: size }}
      aria-label="Lumi, a tiny magical wisdom spirit"
    >
      {/* layered warm golden aura */}
      <div
        className="absolute inset-0 rounded-full blur-2xl pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 50% 55%, #ffd97a 0%, rgba(244,185,66,0.55) 35%, rgba(244,185,66,0) 70%)",
          opacity: glowOpacity,
          transform: "scale(1.15)",
        }}
      />
      {/* subtle halo ring */}
      <div
        className="absolute inset-2 rounded-full pointer-events-none"
        style={{
          border: "1px solid #f4b942",
          opacity: ringOpacity,
        }}
      />

      {/* character */}
      <img
        src={lumiImg}
        alt=""
        draggable={false}
        className={cn("relative w-full h-full object-contain select-none", float)}
        style={{
          filter:
            mood === "calm"
              ? "drop-shadow(0 6px 14px rgba(40,30,10,0.18))"
              : "drop-shadow(0 8px 18px rgba(180,120,20,0.35)) drop-shadow(0 0 14px rgba(255,217,122,0.45))",
        }}
      />

      {/* always-on twinkling stars overlay (positioned around Lumi's aura,
          layered above the baked-in image stars to make them feel alive) */}
      <svg
        viewBox="0 0 120 120"
        className="absolute inset-0 w-full h-full pointer-events-none"
        fill="#ffd97a"
        aria-hidden
      >
        {[
          { cx: 14, cy: 28, r: 1.1, d: "0s" },
          { cx: 102, cy: 22, r: 1.4, d: "0.6s" },
          { cx: 110, cy: 60, r: 1, d: "1.1s" },
          { cx: 96, cy: 96, r: 1.2, d: "0.3s" },
          { cx: 26, cy: 104, r: 1, d: "0.9s" },
          { cx: 8, cy: 70, r: 1.3, d: "1.4s" },
          { cx: 60, cy: 8, r: 1, d: "0.5s" },
          { cx: 60, cy: 112, r: 0.9, d: "1.7s" },
        ].map((s, i) => (
          <circle
            key={`d-${i}`}
            cx={s.cx}
            cy={s.cy}
            r={s.r}
            className="animate-twinkle"
            style={{ animationDelay: s.d, transformOrigin: `${s.cx}px ${s.cy}px` }}
          />
        ))}
        {[
          { x: 18, y: 50, d: "0.2s" },
          { x: 100, y: 78, d: "1.0s" },
          { x: 40, y: 18, d: "1.5s" },
        ].map((s, i) => (
          <path
            key={`s-${i}`}
            d={`M${s.x} ${s.y} l1.2 2.4 l2.4 1.2 l-2.4 1.2 l-1.2 2.4 l-1.2 -2.4 l-2.4 -1.2 l2.4 -1.2 z`}
            className="animate-twinkle"
            style={{ animationDelay: s.d, transformOrigin: `${s.x + 0.5}px ${s.y + 3}px` }}
          />
        ))}
      </svg>

      {/* mood sparkles (extra burst when thinking/happy) */}
      {(mood === "thinking" || mood === "happy") && (
        <svg
          viewBox="0 0 120 120"
          className="absolute inset-0 w-full h-full pointer-events-none"
          fill="#ffd97a"
          aria-hidden
        >
          <path
            d="M16 50 l1.4 2.8 l2.8 1.4 l-2.8 1.4 l-1.4 2.8 l-1.4 -2.8 l-2.8 -1.4 l2.8 -1.4 z"
            className="animate-sparkle"
          />
          <circle cx="106" cy="34" r="1.4" className="animate-sparkle" style={{ animationDelay: "0.4s" }} />
          <path
            d="M104 92 l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z"
            className="animate-sparkle"
            style={{ animationDelay: "0.8s" }}
          />
          {mood === "thinking" && (
            <>
              <circle cx="22" cy="98" r="1.2" className="animate-sparkle" style={{ animationDelay: "0.3s" }} />
              <path
                d="M96 70 l0.8 1.6 l1.6 0.8 l-1.6 0.8 l-0.8 1.6 l-0.8 -1.6 l-1.6 -0.8 l1.6 -0.8 z"
                className="animate-sparkle"
                style={{ animationDelay: "1.1s" }}
              />
              <circle cx="44" cy="14" r="1" className="animate-sparkle" style={{ animationDelay: "0.6s" }} />
            </>
          )}
        </svg>
      )}
    </div>
  );
}

export function Sparkles({ className }: { className?: string }) {
  return <span className={cn("text-gold", className)}>✨</span>;
}
