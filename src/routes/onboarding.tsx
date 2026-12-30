import { requireAuth } from "@/lib/require-auth";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Lumi, Sparkles } from "@/components/Lumi";
import { RegionDetector } from "@/components/RegionDetector";
import {
  useLumora,
  type Palette,
  type Purpose,
  type LearningStyle,
  type LocationMode,
  type NotifyTime,
} from "@/lib/lumora-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/onboarding")({
  beforeLoad: requireAuth,
  component: Onboarding,
});

const PALETTES: { id: Palette; name: string; desc: string; swatches: string[] }[] = [
  {
    id: "sakura",
    name: "Sakura Morning",
    desc: "cream · rose · lavender · gold",
    swatches: ["#fdf4ee", "#f5c6cf", "#c9a7e0", "#e8c275"],
  },
  {
    id: "ocean",
    name: "Calm Ocean",
    desc: "blue · mint · white · navy",
    swatches: ["#eaf3fb", "#b6e3da", "#86b3d9", "#1f3a68"],
  },
  {
    id: "cosmic",
    name: "Cosmic Night",
    desc: "purple · black · blue · silver",
    swatches: ["#3a2c5e", "#15102b", "#5c6bc0", "#c9c9d6"],
  },
  {
    id: "nature",
    name: "Nature Bloom",
    desc: "green · cream · soft brown",
    swatches: ["#e8efe1", "#a8c79a", "#c2b08a", "#6e5a3a"],
  },
];

const PURPOSES: { id: Purpose; label: string; emoji: string }[] = [
  { id: "career", label: "Grow my career", emoji: "💼" },
  { id: "world", label: "Understand the world better", emoji: "🌎" },
  { id: "smarter", label: "Become smarter everyday", emoji: "🧠" },
  { id: "build", label: "Build something of my own", emoji: "🚀" },
  { id: "exploring", label: "Just exploring", emoji: "✨" },
];

const CAREER_FIELDS = [
  "Artificial Intelligence",
  "Data & Analytics",
  "Software Development",
  "Business",
  "Finance",
  "Design",
  "Marketing",
  "Healthcare",
  "Still figuring out",
];
const CAREER_HELP = [
  "Industry trends",
  "Skills to learn",
  "Tools becoming popular",
  "Project ideas",
  "Opportunities",
];

const STYLES: { id: LearningStyle; emoji: string; name: string; desc: string }[] = [
  { id: "classic", emoji: "☕", name: "Classic", desc: "Clean summaries and explanations" },
  { id: "fun", emoji: "😂", name: "Fun", desc: "Memes, humor and relatable examples" },
  { id: "deep", emoji: "🧠", name: "Deep", desc: "Detailed explanations and analysis" },
  { id: "professional", emoji: "💼", name: "Professional", desc: "Career and industry focused" },
];

const LOCATIONS: { id: LocationMode; emoji: string; label: string }[] = [
  { id: "auto", emoji: "📍", label: "Auto detect location" },
  { id: "manual", emoji: "🏡", label: "Choose manually" },
  { id: "global", emoji: "🌎", label: "Global only" },
];

const NOTIFY: { id: NotifyTime; label: string; hint: string }[] = [
  { id: "morning", label: "Morning", hint: "07:30" },
  { id: "afternoon", label: "Afternoon", hint: "13:00" },
  { id: "night", label: "Night", hint: "20:30" },
  { id: "custom", label: "Custom time", hint: "pick one" },
];

const LANGUAGES = [
  "English",
  "Hindi",
  "Telugu",
  "Spanish",
  "French",
  "Mandarin",
  "Arabic",
  "Portuguese",
  "German",
  "Japanese",
];

function Onboarding() {
  const { update } = useLumora();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);

  // local draft so palette preview is instant
  const [palette, setPalette] = useState<Palette>("sakura");
  const [purpose, setPurpose] = useState<Purpose | null>(null);
  const [careerField, setCareerField] = useState<string | undefined>();
  const [careerHelp, setCareerHelp] = useState<string | undefined>();
  const [style, setStyle] = useState<LearningStyle>("classic");
  const [perspective, setPerspective] = useState(true);
  const [primary, setPrimary] = useState("English");
  const [comfort, setComfort] = useState("English");
  const [location, setLocation] = useState<LocationMode>("global");
  const [locationLabel, setLocationLabel] = useState<string | undefined>();
  const [notify, setNotify] = useState<NotifyTime>("morning");
  const [customTime, setCustomTime] = useState("08:00");

  // Apply palette preview immediately
  const applyPalette = (p: Palette) => {
    setPalette(p);
    if (typeof document !== "undefined") document.documentElement.setAttribute("data-palette", p);
  };

  const totalSteps = 8 + (purpose === "career" ? 1 : 0); // career inserts a sub-step
  const careerSubstep = purpose === "career" && step === 3; // shown between purpose & style

  const next = () => setStep((s) => s + 1);
  const back = () => setStep((s) => Math.max(0, s - 1));

  const finish = () => {
    update({
      onboarded: true,
      palette,
      purpose,
      careerField,
      careerHelp,
      learningStyle: style,
      perspective,
      primaryLanguage: primary,
      comfortLanguage: comfort,
      location,
      locationLabel,
      notifyTime: notify,
      customTime,
    });
    navigate({ to: "/today" });
  };

  // step mapping: 0 welcome, 1 palette, 2 purpose, (3 career if career), then style, perspective, language, location, notify
  const renderedStep = (() => {
    if (step === 0) return <StepWelcome onNext={next} />;
    if (step === 1) return <StepPalette palette={palette} onPick={applyPalette} />;
    if (step === 2) return <StepPurpose value={purpose} onPick={setPurpose} />;
    if (careerSubstep)
      return (
        <StepCareer
          field={careerField}
          setField={setCareerField}
          help={careerHelp}
          setHelp={setCareerHelp}
        />
      );
    const offset = purpose === "career" ? 1 : 0;
    if (step === 3 + offset) return <StepStyle value={style} onPick={setStyle} />;
    if (step === 4 + offset)
      return <StepPerspective value={perspective} onChange={setPerspective} />;
    if (step === 5 + offset)
      return (
        <StepLanguage
          primary={primary}
          setPrimary={setPrimary}
          comfort={comfort}
          setComfort={setComfort}
        />
      );
    if (step === 6 + offset)
      return (
        <StepLocation
          value={location}
          onPick={setLocation}
          label={locationLabel}
          setLabel={setLocationLabel}
        />
      );
    if (step === 7 + offset)
      return (
        <StepNotify
          value={notify}
          onPick={setNotify}
          customTime={customTime}
          setCustomTime={setCustomTime}
        />
      );
    return null;
  })();

  const isLast = step >= 7 + (purpose === "career" ? 1 : 0);
  const canAdvance = (() => {
    if (step === 2) return purpose !== null;
    if (careerSubstep) return !!careerField && !!careerHelp;
    return true;
  })();

  return (
    <div className="min-h-dvh flex flex-col safe-top">
      {/* progress */}
      <div className="px-5 pt-4">
        <div className="h-1.5 w-full rounded-full bg-foreground/8 overflow-hidden">
          <div
            className="h-full grad-primary transition-all duration-500"
            style={{ width: `${((step + 1) / totalSteps) * 100}%` }}
          />
        </div>
      </div>

      <div className="flex-1 flex flex-col px-5 pt-6 pb-32 max-w-md w-full mx-auto">
        {renderedStep}
      </div>

      <div className="fixed bottom-0 inset-x-0 safe-bottom px-5 pb-4 pt-3 bg-gradient-to-t from-background/95 to-transparent">
        <div className="max-w-md mx-auto flex gap-3">
          {step > 0 && (
            <button onClick={back} className="px-5 py-3 rounded-2xl glass text-sm font-medium">
              Back
            </button>
          )}
          {step > 0 &&
            (isLast ? (
              <button
                onClick={finish}
                disabled={!canAdvance}
                className="flex-1 grad-primary text-primary-foreground rounded-2xl py-3.5 font-semibold shadow-soft disabled:opacity-50"
              >
                Enter Lumora ✨
              </button>
            ) : (
              <button
                onClick={next}
                disabled={!canAdvance}
                className="flex-1 grad-primary text-primary-foreground rounded-2xl py-3.5 font-semibold shadow-soft disabled:opacity-50"
              >
                Continue
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- step components ---------------- */

function StepWelcome({ onNext }: { onNext: () => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center gap-6">
      <Lumi size={160} mood="happy" />
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold">
          Hi, I'm Lumi <Sparkles />
        </h1>
        <p className="text-muted-foreground leading-relaxed px-4">
          Your little guide through the world's knowledge.
          <br />
          Let's create your personal learning space.
        </p>
      </div>
      <button
        onClick={onNext}
        className="grad-primary text-primary-foreground rounded-2xl px-8 py-3.5 font-semibold shadow-soft mt-4"
      >
        Begin ✨
      </button>
    </div>
  );
}

function StepHeader({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-5">
      <h2 className="text-2xl font-semibold">{title}</h2>
      {hint && <p className="text-sm text-muted-foreground mt-1">{hint}</p>}
    </div>
  );
}

function StepPalette({ palette, onPick }: { palette: Palette; onPick: (p: Palette) => void }) {
  return (
    <div>
      <StepHeader
        title="Pick your Lumora vibe ✨"
        hint="You can change this anytime in your profile."
      />
      <div className="grid grid-cols-1 gap-3">
        {PALETTES.map((p) => {
          const active = palette === p.id;
          return (
            <button
              key={p.id}
              onClick={() => onPick(p.id)}
              className={cn(
                "glass rounded-2xl p-4 text-left transition-all",
                active && "ring-2 ring-primary scale-[1.01] shadow-glow",
              )}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="font-semibold">{p.name}</div>
                  <div className="text-xs text-muted-foreground">{p.desc}</div>
                </div>
                {active && <span className="text-primary text-xl">✓</span>}
              </div>
              <div className="flex gap-2">
                {p.swatches.map((c) => (
                  <div
                    key={c}
                    className="h-10 flex-1 rounded-xl shadow-inner"
                    style={{ background: c }}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepPurpose({ value, onPick }: { value: Purpose | null; onPick: (p: Purpose) => void }) {
  return (
    <div>
      <StepHeader title="Why are you here?" hint="Pick one — Lumi tailors what blooms each day." />
      <div className="grid gap-2.5">
        {PURPOSES.map((p) => {
          const active = value === p.id;
          return (
            <button
              key={p.id}
              onClick={() => onPick(p.id)}
              className={cn(
                "glass rounded-2xl px-4 py-3.5 flex items-center gap-3 text-left transition-all",
                active && "ring-2 ring-primary scale-[1.01] bg-primary/10 shadow-glow",
              )}
            >
              <span className="text-2xl">{p.emoji}</span>
              <span className="font-medium flex-1">{p.label}</span>
              {active && <span className="text-primary text-xl">✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepCareer({
  field,
  setField,
  help,
  setHelp,
}: {
  field?: string;
  setField: (s: string) => void;
  help?: string;
  setHelp: (s: string) => void;
}) {
  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <Lumi size={56} />
        <div>
          <h2 className="text-xl font-semibold">Tell me a bit more</h2>
          <p className="text-xs text-muted-foreground">So I can blossom the right ideas for you.</p>
        </div>
      </div>

      <div className="space-y-5">
        <div>
          <div className="text-sm font-medium mb-2">What field interests you?</div>
          <div className="flex flex-wrap gap-2">
            {CAREER_FIELDS.map((f) => (
              <button
                key={f}
                onClick={() => setField(f)}
                className={cn(
                  "px-3 py-2 rounded-full text-sm glass",
                  field === f && "grad-primary text-primary-foreground border-transparent",
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-sm font-medium mb-2">What should Lumi help with?</div>
          <div className="flex flex-wrap gap-2">
            {CAREER_HELP.map((f) => (
              <button
                key={f}
                onClick={() => setHelp(f)}
                className={cn(
                  "px-3 py-2 rounded-full text-sm glass",
                  help === f && "grad-primary text-primary-foreground border-transparent",
                )}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StepStyle({
  value,
  onPick,
}: {
  value: LearningStyle;
  onPick: (s: LearningStyle) => void;
}) {
  return (
    <div>
      <StepHeader title="How does your mind like learning?" hint="The same story, your way." />
      <div className="grid gap-2.5">
        {STYLES.map((s) => {
          const active = value === s.id;
          return (
            <button
              key={s.id}
              onClick={() => onPick(s.id)}
              className={cn(
                "glass rounded-2xl p-4 text-left transition-all",
                active && "ring-2 ring-primary scale-[1.01] bg-primary/10 shadow-glow",
              )}
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{s.emoji}</span>
                <div className="flex-1">
                  <div className="font-semibold">{s.name} Mode</div>
                  <div className="text-xs text-muted-foreground">{s.desc}</div>
                </div>
                {active && <span className="text-primary text-xl">✓</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function StepPerspective({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div>
      <StepHeader
        title="Would you like different viewpoints?"
        hint="Helps you see issues from multiple angles."
      />
      <div className="glass rounded-2xl p-5 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="font-semibold">Perspective Mode</div>
            <div className="text-xs text-muted-foreground">
              {value ? "On — balanced views" : "Off — simple factual"}
            </div>
          </div>
          <button
            onClick={() => onChange(!value)}
            className={cn(
              "relative w-14 h-8 rounded-full transition-colors",
              value ? "bg-primary" : "bg-foreground/15",
            )}
          >
            <span
              className={cn(
                "absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all",
                value ? "left-7" : "left-1",
              )}
            />
          </button>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {value
            ? "Lumi will show different perspectives and a neutral summary so you can form your own view."
            : "Lumi will give you a simple factual explanation — no extra angles."}
        </p>
      </div>
      <p className="text-xs text-muted-foreground text-center">You can switch this anytime.</p>
    </div>
  );
}

function StepLanguage({
  primary,
  setPrimary,
  comfort,
  setComfort,
}: {
  primary: string;
  setPrimary: (s: string) => void;
  comfort: string;
  setComfort: (s: string) => void;
}) {
  return (
    <div>
      <StepHeader
        title="Your languages"
        hint="Read in one, get tough ideas explained in another."
      />
      <div className="space-y-5">
        <div>
          <div className="text-sm font-medium mb-2">Primary language</div>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l}
                onClick={() => setPrimary(l)}
                className={cn(
                  "px-3 py-2 rounded-full text-sm glass",
                  primary === l && "grad-primary text-primary-foreground border-transparent",
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-sm font-medium mb-2">Comfort language</div>
          <div className="flex flex-wrap gap-2">
            {LANGUAGES.map((l) => (
              <button
                key={l}
                onClick={() => setComfort(l)}
                className={cn(
                  "px-3 py-2 rounded-full text-sm glass",
                  comfort === l && "grad-primary text-primary-foreground border-transparent",
                )}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StepLocation({
  value,
  onPick,
  label,
  setLabel,
}: {
  value: LocationMode;
  onPick: (v: LocationMode) => void;
  label?: string;
  setLabel: (s: string) => void;
}) {
  return (
    <div>
      <StepHeader
        title="Should Lumi personalize local updates?"
        hint="Only used to surface relevant regional blooms."
      />
      <div className="grid gap-2.5">
        {LOCATIONS.map((l) => {
          const active = value === l.id;
          return (
            <button
              key={l.id}
              onClick={() => onPick(l.id)}
              className={cn(
                "glass rounded-2xl p-4 text-left flex items-center gap-3 transition-all",
                active && "ring-2 ring-primary bg-primary/10 shadow-glow",
              )}
            >
              <span className="text-2xl">{l.emoji}</span>
              <span className="font-medium flex-1">{l.label}</span>
              {active && <span className="text-primary text-xl">✓</span>}
            </button>
          );
        })}
        {value === "auto" && <RegionDetector label={label} onDetected={setLabel} />}
        {value === "manual" && (
          <input
            value={label ?? ""}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Your city or region"
            className="glass rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary"
          />
        )}
      </div>
    </div>
  );
}

function StepNotify({
  value,
  onPick,
  customTime,
  setCustomTime,
}: {
  value: NotifyTime;
  onPick: (v: NotifyTime) => void;
  customTime: string;
  setCustomTime: (s: string) => void;
}) {
  return (
    <div>
      <StepHeader
        title="When should Lumi prepare your daily bloom?"
        hint="A gentle nudge, never noisy. Enable reminders in Me after onboarding."
      />
      <div className="grid grid-cols-2 gap-2.5">
        {NOTIFY.map((n) => {
          const active = value === n.id;
          return (
            <button
              key={n.id}
              onClick={() => onPick(n.id)}
              className={cn(
                "glass rounded-2xl p-4 text-left transition-all relative",
                active && "ring-2 ring-primary bg-primary/10 shadow-glow",
              )}
            >
              <div className="font-semibold">{n.label}</div>
              <div className="text-xs text-muted-foreground">{n.hint}</div>
              {active && <span className="absolute top-2 right-3 text-primary">✓</span>}
            </button>
          );
        })}
      </div>
      {value === "custom" && (
        <input
          type="time"
          value={customTime}
          onChange={(e) => setCustomTime(e.target.value)}
          className="mt-4 glass rounded-2xl px-4 py-3 outline-none focus:ring-2 focus:ring-primary w-full"
        />
      )}
    </div>
  );
}
