import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { Lumi } from "@/components/Lumi";
import { useLumora } from "@/lib/lumora-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/lumi")({
  component: LumiTab,
});

interface Msg {
  id: string;
  role: "lumi" | "you";
  text: string;
}

const SUGGESTIONS = ["Summarize today's updates"];

function LumiTab() {
  const { blooms, feedStatus } = useLumora();
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      id: "0",
      role: "lumi",
      text: `Hi, I'm Lumi ✨\n\nI gather little pieces of knowledge from around the world and help you understand what truly matters.\n\nTry asking for a summary of your daily discoveries. For an AI explanation of a story, tap Learn More on its Bloom. Full conversation is coming later. 🌙`,
    },
  ]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, typing]);

  const send = (text: string) => {
    if (!text.trim() || typing) return;
    const userMsg: Msg = { id: crypto.randomUUID(), role: "you", text };
    setMsgs((m) => [...m, userMsg]);
    setInput("");
    setTyping(true);
    setTimeout(() => {
      const summary = /summari|today|updates/i.test(text)
        ? feedStatus === "loading"
          ? "I’m still gathering the feed. Try again in a moment."
          : (feedStatus === "demo"
              ? "Sample discoveries (not current news):"
              : "Here are your current discoveries:") +
            "\n" +
            blooms.map((b) => "• " + b.title).join("\n")
        : "My full chat is not available yet. Open a discovery and select Learn More for an article-based explanation.";
      const reply: Msg = { id: crypto.randomUUID(), role: "lumi", text: summary };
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
          <p className="text-xs text-muted-foreground">a tiny wisdom spirit ✨ · chat preview</p>
        </div>
      </div>

      <div className="flex-1 px-4 space-y-3 overflow-y-auto">
        {msgs.map((m) => (
          <div
            key={m.id}
            className={cn("flex", m.role === "you" ? "justify-end" : "justify-start")}
          >
            <div
              className={cn(
                "max-w-[82%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed whitespace-pre-line",
                m.role === "you"
                  ? "grad-primary text-primary-foreground rounded-tr-sm"
                  : "glass rounded-tl-sm",
              )}
            >
              {m.text}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex justify-start">
            <div className="glass rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1">
              <span className="h-2 w-2 rounded-full bg-primary animate-sparkle" />
              <span
                className="h-2 w-2 rounded-full bg-primary animate-sparkle"
                style={{ animationDelay: "0.2s" }}
              />
              <span
                className="h-2 w-2 rounded-full bg-primary animate-sparkle"
                style={{ animationDelay: "0.4s" }}
              />
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {msgs.length <= 1 && (
        <div className="px-4 pb-2 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="text-xs px-3 py-1.5 glass rounded-full"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="px-4 pt-2 pb-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="glass-strong rounded-3xl flex items-center gap-2 px-2 py-1.5 shadow-soft"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask for your daily summary…"
            className="flex-1 bg-transparent outline-none px-3 py-2 text-[15px]"
          />
          <button
            type="submit"
            disabled={typing}
            className="grad-primary text-primary-foreground rounded-2xl px-4 py-2 font-medium text-sm"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
