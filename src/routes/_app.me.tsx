import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  useLumora,
  type Palette,
  type LearningStyle,
  type LocationMode,
  type NotifyTime,
} from "@/lib/lumora-store";
import { Lumi } from "@/components/Lumi";
import { AccountPanel } from "@/components/AccountPanel";
import { ReminderControls } from "@/components/DailyReminder";
import { InstallLumora } from "@/components/InstallLumora";
import { RegionDetector } from "@/components/RegionDetector";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_app/me")({
  component: Me,
});

const PALETTES: { id: Palette; name: string; swatches: string[] }[] = [
  { id: "sakura", name: "Sakura Morning", swatches: ["#fdf4ee", "#f5c6cf", "#c9a7e0", "#e8c275"] },
  { id: "ocean", name: "Calm Ocean", swatches: ["#eaf3fb", "#b6e3da", "#86b3d9", "#1f3a68"] },
  { id: "cosmic", name: "Cosmic Night", swatches: ["#3a2c5e", "#15102b", "#5c6bc0", "#c9c9d6"] },
  { id: "nature", name: "Nature Bloom", swatches: ["#e8efe1", "#a8c79a", "#c2b08a", "#6e5a3a"] },
];

const STYLES: LearningStyle[] = ["classic", "fun", "deep", "professional"];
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
const LOCATIONS: LocationMode[] = ["auto", "manual", "global"];
const NOTIFY: NotifyTime[] = ["morning", "afternoon", "night", "custom"];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-3xl p-4 mb-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">{title}</div>
      {children}
    </div>
  );
}

function Pill({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "px-3 py-1.5 rounded-full text-sm capitalize transition",
        active ? "grad-primary text-primary-foreground" : "glass",
      )}
    >
      {children}
    </button>
  );
}

function Me() {
  const { prefs, update, reset } = useLumora();
  const navigate = useNavigate();

  return (
    <div className="px-5 pt-6 max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-5">
        <Lumi size={64} />
        <div>
          <h1 className="text-2xl font-semibold">Your space ☁️</h1>
          <p className="text-sm text-muted-foreground">Shape how Lumi shows up.</p>
        </div>
      </div>

      <Section title="Your account">
        <AccountPanel />
      </Section>

      <Section title="Install on your phone">
        <InstallLumora />
      </Section>

      <Section title="Color palette">
        <div className="grid grid-cols-2 gap-2.5">
          {PALETTES.map((p) => {
            const active = prefs.palette === p.id;
            return (
              <button
                key={p.id}
                onClick={() => update({ palette: p.id })}
                className={cn("rounded-2xl p-3 text-left glass", active && "ring-2 ring-primary")}
              >
                <div className="text-sm font-medium mb-2">{p.name}</div>
                <div className="flex gap-1">
                  {p.swatches.map((c) => (
                    <div key={c} className="h-6 flex-1 rounded-lg" style={{ background: c }} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Learning style">
        <div className="flex flex-wrap gap-2">
          {STYLES.map((s) => (
            <Pill
              key={s}
              active={prefs.learningStyle === s}
              onClick={() => update({ learningStyle: s })}
            >
              {s}
            </Pill>
          ))}
        </div>
      </Section>

      <Section title="Perspective mode">
        <div className="flex items-center justify-between">
          <div className="text-sm">
            {prefs.perspective ? "On — balanced views" : "Off — simple factual"}
          </div>
          <button
            onClick={() => update({ perspective: !prefs.perspective })}
            className={cn(
              "relative w-14 h-8 rounded-full transition-colors",
              prefs.perspective ? "bg-primary" : "bg-foreground/15",
            )}
          >
            <span
              className={cn(
                "absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all",
                prefs.perspective ? "left-7" : "left-1",
              )}
            />
          </button>
        </div>
      </Section>

      <Section title="Languages">
        <div className="text-xs text-muted-foreground mb-1">Primary</div>
        <div className="flex flex-wrap gap-2 mb-3">
          {LANGUAGES.map((l) => (
            <Pill
              key={l}
              active={prefs.primaryLanguage === l}
              onClick={() => update({ primaryLanguage: l })}
            >
              {l}
            </Pill>
          ))}
        </div>
        <div className="text-xs text-muted-foreground mb-1">Comfort</div>
        <div className="flex flex-wrap gap-2">
          {LANGUAGES.map((l) => (
            <Pill
              key={l}
              active={prefs.comfortLanguage === l}
              onClick={() => update({ comfortLanguage: l })}
            >
              {l}
            </Pill>
          ))}
        </div>
      </Section>

      <Section title="Location">
        <div className="flex flex-wrap gap-2 mb-3">
          {LOCATIONS.map((l) => (
            <Pill key={l} active={prefs.location === l} onClick={() => update({ location: l })}>
              {l}
            </Pill>
          ))}
        </div>
        {prefs.location === "auto" && (
          <RegionDetector
            label={prefs.locationLabel}
            onDetected={(region) => update({ locationLabel: region })}
          />
        )}
        {prefs.location === "manual" && (
          <input
            value={prefs.locationLabel ?? ""}
            onChange={(e) => update({ locationLabel: e.target.value })}
            placeholder="Your city or region"
            className="w-full glass rounded-2xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary text-sm"
          />
        )}
      </Section>

      <Section title="Daily bloom time">
        <p className="text-xs text-muted-foreground mb-2">
          Choose when you want a gentle daily reminder.
        </p>
        <div className="flex flex-wrap gap-2">
          {NOTIFY.map((n) => (
            <Pill key={n} active={prefs.notifyTime === n} onClick={() => update({ notifyTime: n })}>
              {n}
            </Pill>
          ))}
        </div>
        {prefs.notifyTime === "custom" && (
          <input
            type="time"
            value={prefs.customTime ?? "08:00"}
            onChange={(e) => {
              if (e.target.value) update({ customTime: e.target.value });
            }}
            className="mt-3 glass rounded-2xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-primary text-sm"
          />
        )}
        <ReminderControls />
      </Section>

      <Section title="Your goal">
        <div className="flex flex-wrap gap-2 mb-3">
          {(
            [
              ["career", "Career"],
              ["world", "World news"],
              ["smarter", "Learn more"],
              ["build", "Build projects"],
              ["exploring", "Explore"],
            ] as const
          ).map(([id, label]) => (
            <Pill key={id} active={prefs.purpose === id} onClick={() => update({ purpose: id })}>
              {label}
            </Pill>
          ))}
        </div>
        {prefs.purpose === "career" && (
          <>
            <input
              aria-label="Career field"
              value={prefs.careerField ?? ""}
              maxLength={120}
              placeholder="Career field or role"
              onChange={(e) => update({ careerField: e.target.value })}
              className="w-full glass rounded-2xl px-4 py-2.5 text-sm outline-none mb-2"
            />
            <input
              aria-label="Career interests"
              value={prefs.careerHelp ?? ""}
              maxLength={120}
              placeholder="What would you like to learn?"
              onChange={(e) => update({ careerHelp: e.target.value })}
              className="w-full glass rounded-2xl px-4 py-2.5 text-sm outline-none"
            />
          </>
        )}
      </Section>

      <Link to="/about" className="block text-center text-sm text-primary py-3">
        About &amp; privacy
      </Link>
      <button
        onClick={() => {
          reset();
          navigate({ to: "/onboarding" });
        }}
        className="w-full text-sm text-muted-foreground py-4 mt-2"
      >
        Reset Lumora
      </button>
    </div>
  );
}
