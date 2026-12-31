// Device reminder policy. Opt-in is separate from backed-up learning preferences.
export type ReminderMode = "off" | "in-app" | "system" | "push";
export type ReminderState = {
  mode: ReminderMode;
  lastDay?: string;
  lastAt?: number;
  lastTestAt?: number;
};
export const REMINDER_WINDOW_MINUTES = 30;
const MIN_GAP_MS = 18 * 60 * 60 * 1000;
const TEST_GAP_MS = 30_000;
export const DAILY_TAG = "lumora-daily-bloom";
export const TEST_TAG = "lumora-reminder-test";

export function reminderTime(choice: string, custom?: string): string {
  if (choice === "afternoon") return "13:00";
  if (choice === "night") return "20:30";
  if (choice === "custom")
    return /^([01]\d|2[0-3]):[0-5]\d$/.test(custom ?? "") ? custom! : "08:00";
  return "07:30";
}
export function reminderKey(userId?: string) {
  return "lumora.reminders.v1." + (userId ? "account." + userId : "guest");
}
export function parseReminderState(raw: string | null): ReminderState {
  try {
    const x = JSON.parse(raw ?? "null");
    if (!x || !["off", "in-app", "system", "push"].includes(x.mode)) return { mode: "off" };
    const validTime = (v: unknown): v is number =>
      typeof v === "number" && Number.isFinite(v) && v >= 0;
    // Corrupt stored delivery history fails closed instead of replaying notifications.
    if (
      (x.lastAt !== undefined && !validTime(x.lastAt)) ||
      (x.lastDay !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(x.lastDay)) ||
      (x.lastDay === undefined) !== (x.lastAt === undefined) ||
      (x.lastTestAt !== undefined && !validTime(x.lastTestAt))
    )
      return { mode: "off" };
    return { mode: x.mode, lastDay: x.lastDay, lastAt: x.lastAt, lastTestAt: x.lastTestAt };
  } catch {
    return { mode: "off" };
  }
}
export function localClock(date: Date, timeZone?: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const part = (name: string) => parts.find((p) => p.type === name)?.value ?? "";
  return {
    day: part("year") + "-" + part("month") + "-" + part("day"),
    minute: Number(part("hour")) * 60 + Number(part("minute")),
  };
}
export function claimDaily(
  state: ReminderState,
  time: string,
  now: Date,
  visible: boolean,
  complete: boolean,
  timeZone?: string,
): ReminderState | null {
  if (
    state.mode === "off" ||
    state.mode === "push" ||
    (state.mode === "in-app" && !visible) ||
    complete
  )
    return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
  const [h, m] = time.split(":").map(Number);
  const clock = localClock(now, timeZone);
  const delta = clock.minute - h * 60 - m;
  if (delta < 0 || delta >= REMINDER_WINDOW_MINUTES) return null;
  if (
    state.lastDay === clock.day ||
    (state.lastAt !== undefined && now.getTime() - state.lastAt < MIN_GAP_MS)
  )
    return null;
  return { ...state, lastDay: clock.day, lastAt: now.getTime() };
}
export function claimTest(state: ReminderState, now: number): ReminderState | null {
  if (
    state.mode !== "system" ||
    (state.lastTestAt !== undefined && now - state.lastTestAt < TEST_GAP_MS)
  )
    return null;
  return { ...state, lastTestAt: now };
}
export function reminderMessage(time: string): string {
  const hour = Number(time.slice(0, 2));
  if (hour < 12) return "Good morning! Your little corner of knowledge is waiting for you.";
  if (hour < 18) return "A little curiosity break? Your daily Blooms are waiting.";
  return "Wind down with a little wisdom. Your daily Blooms are waiting.";
}
