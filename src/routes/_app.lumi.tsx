import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { Lumi } from "@/components/Lumi";
import { useLumora } from "@/lib/lumora-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/lumi")({
  component: LumiTab,
});

interface Msg { id: string; role: "lumi" | "you"; text: string; }

const SUGGESTIONS = [
  "Summarize today's updates",
  "Why does this matter?",
  "Teach me about small AI models",
  "Explain methane simply",
];

function fakeReply(text: string, style: string): string {
  const t = text.toLowerCase();
  if (t.includes("summari")) return "Today bloomed five things 🌸\n• Small AI models are catching up\n• A quantum step at room temperature\n• A surprise climate pact on methane\n• 4-day week, quietly normalised\n• Local green corridors approved\n\nWant me to go deeper on any one?";
  if (t.includes("methane")) return "Methane is a powerful but short-lived greenhouse gas — think of it as climate change's fast-acting cousin. Cutting it now cools the planet quickly, which buys time for slower CO₂ work. ✨";
  if (t.includes("small") || t.includes("model")) return "Tiny AI models (1B–8B parameters) now run on your phone and rival cloud giants on everyday tasks. Cheaper, faster, more private — and a big nudge to how apps will feel next year.";
  if (t.includes("why")) return "Usually it matters because something shifts: cost, power, or who has access. Tell me which bloom you mean and I'll connect the dots. 🌿";
  return `Lovely question. In ${style} mode, I'd say: the simplest way to think about this is to ask what changes, for whom, and how fast. Want to pick a topic to explore?`;
}

function LumiTab() {
  const { prefs } = useLumora();
  const [msgs, setMsgs] = useState<Msg[]>([
    { id: "0", role: "lumi", text: `Hi, I'm Lumi ✨\n\nI gather little pieces of knowledge from around the world and help you understand what truly matters.\n\nAsk me anything — a headline, an idea, a curiosity. I'll make it feel small and clear. 🌙` },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, typing]);

  const send = (text: string) => {
    if (!text.trim()) return;
    const userMsg: Msg = { id: crypto.randomUUID(), role: "you", text };
    setMsgs((m) => [...m, userMsg]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      const reply: Msg = { id: crypto.randomUUID(), role: "lumi", text: fakeReply(text, prefs.learningStyle) };
      setMsgs((m) => [...m, reply]);
      setTyping(false);
    }, 900);
  };

  return (
    <div className="min-h-dvh flex flex-col max-w-md mx-auto">
      <div className="px-5 pt-6 pb-3 flex items-center gap-3">
        <Lumi size={56} mood={typing ? "thinking" : "happy"} />
        <div>
          <h1 className="text-xl font-semibold">Lumi</h1>
          <p className="text-xs text-muted-foreground">a tiny wisdom spirit ✨</p>
        </div>
      </div>

      <div className="flex-1 px-4 space-y-3 overflow-y-auto">
        {msgs.map((m) => (
          <div key={m.id} className={cn("flex", m.role === "you" ? "justify-end" : "justify-start")}>
            <div className={cn(
              "max-w-[82%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed whitespace-pre-line",
              m.role === "you" ? "grad-primary text-primary-foreground rounded-tr-sm" : "glass rounded-tl-sm",
            )}>{m.text}</div>
          </div>
        ))}
        {typing && (
          <div className="flex justify-start">
            <div className="glass rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1">
              <span className="h-2 w-2 rounded-full bg-primary animate-sparkle" />
              <span className="h-2 w-2 rounded-full bg-primary animate-sparkle" style={{ animationDelay: "0.2s" }} />
              <span className="h-2 w-2 rounded-full bg-primary animate-sparkle" style={{ animationDelay: "0.4s" }} />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {msgs.length <= 1 && (
        <div className="px-4 pb-2 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button key={s} onClick={() => send(s)} className="text-xs px-3 py-1.5 glass rounded-full">
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="px-4 pt-2 pb-3">
        <form onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="glass-strong rounded-3xl flex items-center gap-2 px-2 py-1.5 shadow-soft">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Lumi anything…"
            className="flex-1 bg-transparent outline-none px-3 py-2 text-[15px]"
          />
          <button type="submit" className="grad-primary text-primary-foreground rounded-2xl px-4 py-2 font-medium text-sm">
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
