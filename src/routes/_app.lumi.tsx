import { isSampleRelease } from "@/lib/release-channel";
import { createFileRoute } from "@tanstack/react-router";
import { useState, useRef, useEffect } from "react";
import { useOnline } from "@/hooks/use-online";
import { Lumi } from "@/components/Lumi";
import { useLumora } from "@/lib/lumora-store";
import { cn } from "@/lib/utils";
import { providerLanguage, looksPrivate } from "@/lib/provider-policy";
import { askLumi } from "@/lib/api/gemini.functions";
import {
  storyContext,
  topInterests,
  type ChatInput,
  type GeminiDiagnostic,
} from "@/lib/lumi-intelligence";

export const Route = createFileRoute("/_app/lumi")({ component: LumiTab });

type Source = { title: string; url: string; source: string };
interface Msg {
  id: string;
  role: "lumi" | "you";
  text: string;
  sources?: Source[];
  fallback?: boolean;
  live?: boolean;
  responseTimeMs?: number;
  diagnostic?: GeminiDiagnostic;
}
const INITIAL: Msg = {
  id: "welcome",
  role: "lumi",
  text: "Hi, I'm Lumi ✨\nWhat are you curious about today? Ask me about a bloom, a new idea, or something you didn't understand.",
};
const SUGGESTIONS = [
  "Summarize today's updates",
  "Explain an AI trend simply",
  "What should I explore next?",
];

function LumiTab() {
  const { prefs, blooms, saved, feedStatus } = useLumora();
  const online = useOnline();
  const [msgs, setMsgs] = useState<Msg[]>([INITIAL]);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [slowReply, setSlowReply] = useState(false);
  const [adultDeveloperConsent, setAdultDeveloperConsent] = useState(false);
  const busy = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const latestRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = scrollRef.current;
    if (!container || msgs.length <= 1) return;
    const latest = latestRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top =
      typing || !latest
        ? container.scrollHeight
        : Math.min(
            container.scrollHeight - container.clientHeight,
            container.scrollTop +
              latest.getBoundingClientRect().top -
              container.getBoundingClientRect().top -
              12,
          );
    container.scrollTo({ top: Math.max(0, top), behavior: reduced ? "instant" : "smooth" });
  }, [msgs, typing]);

  useEffect(() => {
    if (!typing) {
      setSlowReply(false);
      return;
    }
    const timer = window.setTimeout(() => setSlowReply(true), 12_000);
    return () => window.clearTimeout(timer);
  }, [typing]);

  async function send(text: string) {
    const question = text.trim().slice(0, 900);
    if (!question || busy.current) return;
    busy.current = true;
    const userMsg: Msg = { id: crypto.randomUUID(), role: "you", text: question };
    const history = [...msgs, userMsg];
    setMsgs(history);
    setInput("");
    setTyping(true);
    // Only the present live feed and saved source-backed stories can support current claims.
    const seen = new Set<string>();
    const candidates = [...blooms, ...saved]
      .filter((b) => b.article && !seen.has(b.id) && (seen.add(b.id), true))
      .slice(0, 8);
    const evidence = storyContext(candidates, new Set(blooms.map((b) => b.id)));
    const request: ChatInput = {
      messages: history
        .filter((m) => m.id !== "welcome" && !m.fallback)
        .slice(-6)
        .map((m) => ({
          role: m.role === "you" ? "user" : "assistant",
          text: m.text.slice(0, 900),
        })),
      stories: evidence,
      style: prefs.learningStyle,
      language: providerLanguage(prefs.comfortLanguage),
      interests: topInterests(prefs.interests),
      purpose: prefs.purpose ?? undefined,
      perspective: prefs.perspective,
      adultDeveloperConsent,
      savedTopics: [...new Set(saved.map((b) => b.category))].slice(0, 5),
    };
    let reply: Msg;
    let diagnostic: GeminiDiagnostic | undefined;
    try {
      if (
        isSampleRelease ||
        !online ||
        !adultDeveloperConsent ||
        request.messages.some((m) => looksPrivate(m.text))
      )
        throw Error("AI consent or privacy check");
      const started = performance.now();
      const result = await askLumi({ data: request });
      const responseTimeMs = Math.max(0, Math.round(performance.now() - started));
      if (result.status === "ai") {
        reply = {
          id: crypto.randomUUID(),
          role: "lumi",
          text: result.chat.reply,
          live: true,
          responseTimeMs,
          sources: result.sources,
        };
      } else {
        diagnostic = "diagnostic" in result ? result.diagnostic : undefined;
        throw new Error("Lumi unavailable");
      }
    } catch {
      const summary = /summari|today|updates/i.test(question);
      reply = {
        id: crypto.randomUUID(),
        role: "lumi",
        fallback: true,
        diagnostic,
        text:
          summary && feedStatus !== "loading"
            ? (feedStatus === "demo"
                ? "Sample discoveries (not current news):"
                : "Here are your recent provider headlines (check publication dates):") +
              "\n" +
              blooms.map((b) => "• " + b.title).join("\n")
            : isSampleRelease
              ? "I’m in sample mode, so I can guide you through the available Blooms but can’t answer arbitrary questions using live AI. " +
                (blooms[0]
                  ? "A good place to start: " + blooms[0].title + ". Open Today to explore it!"
                  : "Explore your Knowledge Garden.")
              : !online
                ? "You’re offline. Reconnect when you want to ask Lumi a live question."
                : !adultDeveloperConsent
                  ? "Live AI is off. You can still explore your Blooms and their sources."
                  : looksPrivate(question)
                    ? "I won’t send private information to the AI service. Try a general news question instead."
                    : diagnostic === "LUMORA_QUOTA" || diagnostic === "GEMINI_HTTP_429"
                      ? "The AI request limit has been reached. Please wait before trying again."
                      : diagnostic === "GEMINI_TIMEOUT"
                        ? "Gemini took too long to respond. Nothing in your Garden has changed; try again later."
                        : diagnostic === "GEMINI_HTTP_503"
                          ? "Gemini is temporarily unavailable. Your Garden is safe; please try later rather than sending the same question again."
                          : "My developer-test AI is unavailable right now. You can still read the original sources.",
      };
    } finally {
      busy.current = false;
      setTyping(false);
    }
    setMsgs((m) => [...m, reply]);
  }
  return (
    <div className="lumi-chat flex flex-col max-w-md mx-auto">
      <div
        ref={scrollRef}
        className="lumi-chat-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain"
      >
        <div className="px-5 pt-6 pb-3 flex items-center gap-3">
          <Lumi size={56} mood={typing ? "thinking" : "happy"} />
          <div className="flex-1">
            <h1 className="text-xl font-semibold">Lumi</h1>
            <p className="text-xs text-muted-foreground">a tiny wisdom spirit ✨</p>
          </div>
          {msgs.length > 1 && (
            <button
              disabled={typing}
              onClick={() => {
                setMsgs([INITIAL]);
                scrollRef.current?.scrollTo({ top: 0, behavior: "instant" });
              }}
              className="text-xs text-muted-foreground disabled:opacity-50"
            >
              New chat
            </button>
          )}
        </div>
        <p className="px-5 mb-3 text-xs text-muted-foreground">
          {isSampleRelease
            ? "Preview · Lumi uses a local sample guide. Live AI is off; your messages aren't sent to Gemini."
            : "Live AI is restricted to approved adult developer testing. Otherwise Lumi uses local fallback. Google may use and review free-tier prompts and responses; never share personal, sensitive or confidential details. AI can make mistakes."}
        </p>
        {!isSampleRelease && (
          <label className="mx-5 mb-3 text-xs text-muted-foreground flex items-start gap-2">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={adultDeveloperConsent}
              onChange={(e) => setAdultDeveloperConsent(e.target.checked)}
            />
            <span>
              I am 18+ and consent to sending non-personal developer-test questions to Gemini.
            </span>
          </label>
        )}
        <div
          role="log"
          aria-label="Conversation with Lumi"
          className="px-4 space-y-3 pb-3"
          aria-live="polite"
        >
          {msgs.map((m, index) => (
            <div
              ref={index === msgs.length - 1 ? latestRef : undefined}
              key={m.id}
              className={cn("flex", m.role === "you" ? "justify-end" : "justify-start")}
            >
              <div
                className={cn(
                  "max-w-[86%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed whitespace-pre-line",
                  m.role === "you"
                    ? "grad-primary text-primary-foreground rounded-tr-sm"
                    : "glass rounded-tl-sm",
                )}
              >
                {m.text}
                {m.live && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Live AI · Gemini
                    {m.responseTimeMs !== undefined &&
                      ` · ${(m.responseTimeMs / 1000).toFixed(1)}s`}
                  </p>
                )}
                {m.fallback && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    AI unavailable · local fallback
                    {!isSampleRelease && m.diagnostic && (
                      <span className="block">Developer diagnostic: {m.diagnostic}</span>
                    )}
                  </p>
                )}
                {!!m.sources?.length && (
                  <div className="mt-3 pt-2 border-t border-foreground/10 space-y-1.5 text-xs">
                    <p className="text-muted-foreground">Sources</p>
                    {m.sources.map((s) => (
                      <a
                        key={s.url}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-primary underline"
                      >
                        {s.source}: {s.title}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {typing && (
            <div className="flex justify-start">
              <div
                role="status"
                className="glass rounded-2xl rounded-tl-sm px-4 py-3 flex items-center gap-2"
              >
                <span className="h-2 w-2 rounded-full bg-primary animate-sparkle" />
                <span className="text-xs text-muted-foreground">
                  {slowReply
                    ? "Still waiting for Gemini… no need to send again."
                    : "Lumi is thinking…"}
                </span>
              </div>
            </div>
          )}
        </div>
        {msgs.length <= 1 && (
          <div className="px-4 pb-2 flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => void send(s)}
                className="text-xs px-3 py-1.5 glass rounded-full"
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="shrink-0 px-4 pt-2 pb-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(input);
          }}
          className="glass-strong rounded-3xl flex items-center gap-2 px-2 py-1.5 shadow-soft"
        >
          <input
            aria-label="Ask Lumi"
            value={input}
            maxLength={900}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask Lumi anything…"
            className="min-w-0 flex-1 bg-transparent outline-none px-3 py-2 text-base"
          />
          <button
            type="submit"
            disabled={typing || !input.trim()}
            className="grad-primary text-primary-foreground rounded-2xl px-4 py-2 font-medium text-sm disabled:opacity-50"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
