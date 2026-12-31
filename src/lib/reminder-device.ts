import { DAILY_TAG, TEST_TAG, parseReminderState, type ReminderState } from "./reminder-policy.ts";

export function canScheduleReminders() {
  return typeof window !== "undefined" && window.isSecureContext && Boolean(navigator.locks);
}
export function supportsSystemReminders() {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    "Notification" in window &&
    "serviceWorker" in navigator
  );
}
export function readReminder(key: string): ReminderState {
  try {
    return parseReminderState(localStorage.getItem(key));
  } catch {
    return { mode: "off" };
  }
}
// All reads/claims/writes share an origin-wide, account-scoped Web Lock.
// Without durable storage or a lock we do not claim the reminder.
export async function mutateReminder(
  key: string,
  mutate: (state: ReminderState) => ReminderState | null,
): Promise<ReminderState | null> {
  if (!canScheduleReminders()) throw Error("This browser cannot safely schedule daily reminders.");
  return navigator.locks.request(key, () => {
    const old = readReminder(key);
    const next = mutate(old);
    if (!next) return null;
    localStorage.setItem(key, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent("lumora-reminder-change", { detail: key }));
    return next;
  });
}
export async function activeWorker(): Promise<ServiceWorkerRegistration> {
  if (!supportsSystemReminders()) throw Error("System notifications aren't supported here.");
  const registered = await navigator.serviceWorker.getRegistration();
  const registration = registered ?? (await navigator.serviceWorker.register("/sw.js"));
  if (registration.active?.state === "activated") return registration;
  // Registration may fail or wait on an older worker; never leave the control hanging.
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(Error("Notification setup is not ready. Reload and try again.")),
          8000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}
export async function showReminderNotification(
  body: string,
  test = false,
  stillAllowed = () => true,
) {
  if (!supportsSystemReminders() || Notification.permission !== "granted")
    throw Error("Allow notifications in browser settings first.");
  const worker = await activeWorker();
  if (!stillAllowed() || Notification.permission !== "granted") return false;
  await worker.showNotification(test ? "Lumi • Test reminder" : "Lumi • Daily Bloom", {
    body,
    icon: "/icons/lumi-192.png",
    badge: "/icons/lumi-192.png",
    tag: test ? TEST_TAG : DAILY_TAG,
    data: { lumoraReminder: true },
    silent: true,
  });
  return true;
}
export async function closeReminderNotifications() {
  if (!supportsSystemReminders()) return;
  try {
    const worker = await navigator.serviceWorker.getRegistration();
    if (!worker) return;
    const notifications = await worker.getNotifications();
    notifications
      .filter((notice) => [DAILY_TAG, TEST_TAG].includes(notice.tag))
      .forEach((notice) => notice.close());
  } catch {
    /* No notification cleanup is possible on this device. */
  }
}
