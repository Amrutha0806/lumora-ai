import { createContext, useContext, useEffect, useState, useRef, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useAccount } from "@/lib/account-auth";
import { accountRequired } from "@/lib/supabase-config";
import { useLumora } from "@/lib/lumora-store";
import { Lumi } from "@/components/Lumi";
import {
  pushConfigured,
  readPushConsent,
  subscribeBackground,
  revokeBackground,
  type PushConsent,
} from "@/lib/push-client";
import {
  claimDaily,
  claimTest,
  reminderKey,
  reminderMessage,
  reminderTime,
  type ReminderMode,
} from "@/lib/reminder-policy";
import {
  canScheduleReminders,
  closeReminderNotifications,
  mutateReminder,
  readReminder,
  showReminderNotification,
  supportsSystemReminders,
} from "@/lib/reminder-device";

type ReminderContext = {
  mode: ReminderMode;
  ready: boolean;
  available: boolean;
  system: boolean;
  timeZone: string;
  permission: string;
  pushAvailable: boolean;
  pushConsent: PushConsent | null;
  busy: boolean;
  status: string;
  changeMode: (mode: ReminderMode) => Promise<void>;
  sendTest: () => Promise<void>;
};
const Context = createContext<ReminderContext | null>(null);
export function DailyReminderProvider({ children }: { children: ReactNode }) {
  const { user } = useAccount();
  const { prefs, hydrated, blooms, feedStatus } = useLumora();
  const key = reminderKey(user?.id);
  const activeAccount = !accountRequired || Boolean(user);
  const time = reminderTime(prefs.notifyTime, prefs.customTime);
  const [mode, setMode] = useState<ReminderMode>("off");
  const [ready, setReady] = useState(false);
  const [available, setAvailable] = useState(false);
  const [system, setSystem] = useState(false);
  const [timeZone, setTimeZone] = useState("");
  const [permission, setPermission] = useState("unavailable");
  const [pushAvailable, setPushAvailable] = useState(false);
  const [pushConsent, setPushConsent] = useState<PushConsent | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [status, setStatus] = useState("");
  const [banner, setBanner] = useState("");
  const complete =
    feedStatus !== "loading" && blooms.length > 0 && prefs.completedToday >= blooms.length;

  useEffect(() => {
    function sync() {
      setAvailable(canScheduleReminders());
      setSystem(supportsSystemReminders());
      setPushAvailable(Boolean(user) && pushConfigured());
      if (user)
        void readPushConsent().then((value) =>
          setPushConsent(value?.owner === user.id ? value : null),
        );
      setMode(readReminder(key).mode);
      setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "Device time");
      setPermission(supportsSystemReminders() ? Notification.permission : "unavailable");
      setReady(true);
    }
    function onStorage(e: StorageEvent) {
      if (e.key === key || e.key === null) sync();
    }
    sync();
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", sync);
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("lumora-reminder-change", sync);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", sync);
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("lumora-reminder-change", sync);
    };
  }, [key, user?.id]);

  useEffect(() => {
    if (mode === "off" || mode === "push" || !activeAccount || !prefs.onboarded || complete)
      setBanner("");
    if (
      !activeAccount ||
      !ready ||
      !hydrated ||
      !prefs.onboarded ||
      !available ||
      mode === "off" ||
      mode === "push"
    )
      return;
    let stopped = false;
    let running = false;
    async function check() {
      if (stopped || running || pending.current) return;
      running = true;
      try {
        setTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "Device time");
        const claimed = await mutateReminder(key, (state) => {
          if (stopped) return null;
          // A blocked/unsupported system permission can still use an in-app nudge
          // when the page is visible, without claiming delivery while hidden.
          const visible = document.visibilityState === "visible";
          if (
            state.mode === "system" &&
            !visible &&
            (!supportsSystemReminders() || Notification.permission !== "granted")
          )
            return null;
          return claimDaily(state, time, new Date(), visible, complete);
        });
        if (!claimed || stopped || ["off", "push"].includes(readReminder(key).mode)) return;
        const body = reminderMessage(time);
        if (claimed.mode === "system" && readReminder(key).mode === "system") {
          try {
            const sent = await showReminderNotification(
              body,
              false,
              () => !stopped && readReminder(key).mode === "system",
            );
            if (sent) return;
          } catch {
            setStatus("System notification unavailable. Check browser settings.");
          }
        }
        if (
          !stopped &&
          !["off", "push"].includes(readReminder(key).mode) &&
          document.visibilityState === "visible"
        )
          setBanner(body);
      } catch {
        if (!stopped)
          setStatus("Daily reminders need working browser storage and a secure connection.");
      } finally {
        running = false;
      }
    }
    void check();
    const interval = setInterval(() => void check(), 15_000);
    const wake = () => void check();
    window.addEventListener("focus", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      stopped = true;
      clearInterval(interval);
      window.removeEventListener("focus", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [key, ready, hydrated, prefs.onboarded, available, mode, time, complete, activeAccount]);

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setStatus("");
    try {
      await action();
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Reminder action failed. Try again.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function changeMode(next: ReminderMode) {
    await run(async () => {
      if (next === "push") {
        if (!user || !pushConfigured())
          throw Error("Background reminders are not configured for this deployment.");
        const consent = await subscribeBackground(
          user.id,
          time,
          Intl.DateTimeFormat().resolvedOptions().timeZone,
          readReminder(key),
        );
        try {
          await mutateReminder(key, (state) => ({ ...state, mode: "push" }));
        } catch (error) {
          await revokeBackground(user.id).catch(() => {});
          throw error;
        }
        setMode("push");
        setPushConsent(consent);
        setPermission(Notification.permission);
        setStatus("Background reminders enabled on this device. Delivery is best-effort.");
        return;
      }
      if (readReminder(key).mode === "push" || pushConsent) {
        await revokeBackground(user?.id);
        setPushConsent(null);
      }
      if (next === "system") {
        if (!supportsSystemReminders())
          throw Error("System notifications aren't supported here. Choose In-app instead.");
        // Request only from a direct user click, never during onboarding or page load.
        const result =
          Notification.permission === "granted"
            ? "granted"
            : await Notification.requestPermission();
        setPermission(result);
        if (result !== "granted")
          throw Error("Notifications weren't permitted. You can choose In-app instead.");
      }
      await mutateReminder(key, (state) => ({ ...state, mode: next }));
      setMode(next);
      if (next !== "system") await closeReminderNotifications();
      setStatus(
        next === "off"
          ? "Reminders turned off on this device."
          : "Your reminder preference is saved on this device.",
      );
    });
  }
  async function sendTest() {
    await run(async () => {
      if (!supportsSystemReminders() || Notification.permission !== "granted")
        throw Error("Allow notifications in your browser first.");
      const claimed = await mutateReminder(key, (state) => claimTest(state, Date.now()));
      if (!claimed) throw Error("Enable system reminders, or wait 30 seconds before another test.");
      const sent = await showReminderNotification(
        "This is a test. Your daily reading progress is unchanged.",
        true,
        () => readReminder(key).mode === "system",
      );
      if (!sent)
        throw Error("Notification was not sent. Check your permission and reminder settings.");
      setStatus("Test notification sent. Check your device notifications.");
    });
  }
  return (
    <Context.Provider
      value={{
        mode,
        ready,
        available,
        system,
        timeZone,
        permission,
        pushAvailable,
        pushConsent,
        busy,
        status,
        changeMode,
        sendTest,
      }}
    >
      {children}
      {banner &&
        mode !== "off" &&
        mode !== "push" &&
        activeAccount &&
        prefs.onboarded &&
        !complete && (
          <aside
            role="status"
            className="fixed z-50 top-5 inset-x-4 mx-auto max-w-sm glass bg-background rounded-3xl shadow-soft p-4"
          >
            <div className="flex gap-3 items-center">
              <Lumi size={44} />
              <div className="flex-1">
                <p className="text-sm font-semibold">A little Bloom from Lumi</p>
                <p className="text-xs text-muted-foreground">{banner}</p>
              </div>
            </div>
            <div className="flex gap-3 mt-3 justify-end">
              <button onClick={() => setBanner("")} className="text-xs text-muted-foreground p-2">
                Dismiss
              </button>
              <Link
                to="/today"
                onClick={() => setBanner("")}
                className="text-xs grad-primary text-primary-foreground px-4 py-2 rounded-full"
              >
                Open Blooms
              </Link>
            </div>
          </aside>
        )}
    </Context.Provider>
  );
}
export function ReminderControls() {
  const c = useContext(Context);
  if (!c) return null;
  const { prefs } = useLumora();
  return (
    <div className="mt-3 pt-3 border-t border-border space-y-3">
      <p className="text-sm font-medium">
        {reminderTime(prefs.notifyTime, prefs.customTime)} · {c.timeZone || "Device time"}
      </p>
      <p className="text-xs text-muted-foreground">
        {c.pushAvailable
          ? "Optional, once a day. System and in-app modes need Lumora open. Background mode uses a saved time and time zone."
          : "Optional, once a day, while Lumora is open. Uses this device’s local time. Closed-app delivery isn't available yet."}
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Reminder mode">
        {(
          [
            ["off", "Off"],
            ["in-app", "In-app"],
            ["system", "System notification"],
          ] as const
        ).map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            aria-pressed={c.mode === mode}
            disabled={!c.ready || !c.available || c.busy || (mode === "system" && !c.system)}
            onClick={() => void c.changeMode(mode)}
            className={
              "rounded-full px-3 py-2 text-xs disabled:opacity-50 " +
              (c.mode === mode ? "grad-primary text-primary-foreground" : "glass")
            }
          >
            {label}
          </button>
        ))}
      </div>
      {(c.pushAvailable || c.mode === "push") && (
        <div className="glass rounded-2xl p-3 space-y-2">
          <p className="text-sm font-medium">Background reminders</p>
          <p className="text-xs text-muted-foreground">
            {c.mode === "push" && c.pushConsent
              ? "Saved schedule: " +
                c.pushConsent.time +
                " · " +
                c.pushConsent.zone +
                ". Update after changing time or travelling. Consent expires after 30 days."
              : "Receive a generic daily notification even when Lumora is closed, if your device supports Web Push. It does not check reading progress."}
          </p>
          {c.mode === "push" &&
            (!c.pushConsent ||
              c.pushConsent.expiresAt <= Date.now() ||
              c.permission !== "granted") && (
              <p className="text-xs text-muted-foreground">
                Subscription needs attention. Re-enable or select Off.
              </p>
            )}
          <button
            type="button"
            disabled={!c.pushAvailable || !c.available || c.busy}
            onClick={() => void c.changeMode("push")}
            className="w-full glass rounded-2xl py-2.5 text-sm disabled:opacity-50"
          >
            {c.mode === "push"
              ? "Update / renew background schedule"
              : "Enable background reminders"}
          </button>
          {c.mode === "push" && (
            <button
              type="button"
              disabled={c.busy || !c.available}
              onClick={() => void c.changeMode("off")}
              className="w-full glass rounded-2xl py-2.5 text-sm disabled:opacity-50"
            >
              Turn off background reminders
            </button>
          )}
        </div>
      )}
      {!c.available && c.ready && (
        <p className="text-xs text-muted-foreground">
          This browser doesn't support safe reminder scheduling.
        </p>
      )}
      {c.mode === "system" && c.permission !== "granted" && (
        <p className="text-xs text-muted-foreground">
          System notifications are blocked. Allow them in browser settings or select In-app.
        </p>
      )}
      {c.mode === "system" && c.permission === "granted" && (
        <button
          type="button"
          disabled={c.busy}
          onClick={() => void c.sendTest()}
          className="w-full glass rounded-2xl py-2.5 text-sm disabled:opacity-50"
        >
          Send test notification
        </button>
      )}
      {c.status && (
        <p role="status" className="text-xs text-muted-foreground">
          {c.status}
        </p>
      )}
    </div>
  );
}
