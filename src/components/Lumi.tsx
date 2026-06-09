import { cn } from "@/lib/utils";
import lumiImg from "@/assets/lumi-character.png";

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

      {/* mood sparkles */}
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
