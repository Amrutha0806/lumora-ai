import { getSupabase } from "./supabase-client";
import {
  activeWorker,
  closeReminderNotifications,
  supportsSystemReminders,
  mutateReminder,
} from "./reminder-device";
import { reminderKey, type ReminderState } from "./reminder-policy";

const DB = "lumora-push-consent-v1";
const STORE = "consent";
const KEY = "device";
const VAPID = import.meta.env.VITE_LUMORA_PUSH_PUBLIC_KEY ?? "";
const ORIGIN = import.meta.env.VITE_LUMORA_PUSH_ORIGIN ?? "";
export type PushConsent = {
  device: string;
  owner: string;
  time: string;
  zone: string;
  expiresAt: number;
  lastAt?: number;
  lastDay?: string;
};
export function pushConfigured() {
  return (
    !["demo", "beta"].includes(import.meta.env.VITE_LUMORA_RELEASE_CHANNEL ?? "") &&
    typeof window !== "undefined" &&
    ORIGIN === location.origin &&
    /^B[A-Za-z0-9_-]{86}$/.test(VAPID) &&
    supportsSystemReminders() &&
    "PushManager" in window &&
    "indexedDB" in window
  );
}
function openConsent(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onerror = () => reject(Error("Device notification storage is unavailable."));
    request.onsuccess = () => resolve(request.result);
    request.onblocked = () => reject(Error("Close other Lumora tabs and try again."));
  });
}
async function consentTransaction<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openConsent();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = work(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(Error("Device notification storage could not be saved."));
      tx.onabort = () => reject(Error("Device notification storage was interrupted."));
    });
  } finally {
    db.close();
  }
}
export async function readPushConsent(): Promise<PushConsent | null> {
  try {
    return (await consentTransaction("readonly", (s) => s.get(KEY))) ?? null;
  } catch {
    return null;
  }
}
export async function clearPushConsent() {
  if (typeof indexedDB === "undefined") return;
  await consentTransaction("readwrite", (s) => s.delete(KEY));
}
function serverKey(): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(VAPID.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
}
async function callPush(body: object) {
  const client = getSupabase();
  if (!client) throw Error("Sign in before using background reminders.");
  const { data, error } = await client.functions.invoke("lumora-reminders", {
    body,
    timeout: 8000,
  });
  if (error || data?.ok !== true)
    throw Error("The background reminder service isn't available for this account or device.");
}
function lastLocalDay(state: ReminderState) {
  return state.lastAt !== undefined && Date.now() - state.lastAt < 18 * 3600_000;
}
async function registerBackground(owner: string, time: string, zone: string, local: ReminderState) {
  if (!pushConfigured())
    throw Error(
      "Background reminders need the configured HTTPS deployment and a supported browser.",
    );
  if (Notification.permission !== "granted")
    throw Error("Allow notifications in your browser first.");
  const previous = await readPushConsent();
  const worker = await activeWorker();
  let sub = await worker.pushManager.getSubscription();
  const desired = serverKey();
  const subscribedKey = sub?.options.applicationServerKey;
  const keyMatches =
    subscribedKey &&
    new Uint8Array(subscribedKey).every((byte, i) => byte === desired[i]) &&
    subscribedKey.byteLength === desired.length;
  const reuse = previous?.owner === owner && previous.expiresAt > Date.now() && sub && keyMatches;
  if (!reuse && sub) {
    await clearPushConsent();
    if (!(await sub.unsubscribe()))
      throw Error("Couldn't replace the previous subscription. Try browser notification settings.");
    sub = null;
    if (previous?.owner === owner)
      await callPush({ action: "revoke", device: previous.device }).catch(() => {});
  }
  if (!sub)
    sub = await worker.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: serverKey(),
    });
  const device = reuse ? previous!.device : crypto.randomUUID();
  const serialized = sub.toJSON();
  const keys = serialized.keys;
  if (!keys?.p256dh || !keys?.auth) throw Error("Browser subscription is incomplete.");
  try {
    await callPush({
      action: "register",
      owner,
      device,
      endpoint: sub.endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      zone,
      time,
      suppress: lastLocalDay(local),
    });
    // Preserve prior push receipt when schedule changes. Seed from previous local delivery
    // to avoid a local and push notification in the same daily window.
    const state: PushConsent = {
      device,
      owner,
      time,
      zone,
      expiresAt: Date.now() + 30 * 86400_000,
      lastAt: reuse ? previous!.lastAt : local.lastAt,
      lastDay: reuse ? previous!.lastDay : local.lastDay,
    };
    // Read and write in one transaction so an arriving push receipt is never overwritten.
    const db = await openConsent();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        const store = tx.objectStore(STORE);
        const request = store.get(KEY);
        request.onsuccess = () => {
          const current = request.result as PushConsent | undefined;
          if (
            current?.device === device &&
            current.owner === owner &&
            (current.lastAt ?? 0) > (state.lastAt ?? 0)
          ) {
            state.lastAt = current.lastAt;
            state.lastDay = current.lastDay;
          }
          store.put(state, KEY);
        };
        tx.oncomplete = () => resolve();
        tx.onerror = tx.onabort = () => reject(Error("Device consent could not be saved."));
      });
    } finally {
      db.close();
    }
    return state;
  } catch (e) {
    // Revoke a possible partially registered device; no fresh consent survives failure.
    await clearPushConsent().catch(() => {});
    await sub.unsubscribe().catch(() => false);
    await callPush({ action: "revoke", device }).catch(() => {});
    throw e;
  }
}
// Local consent is removed *before* logout or mode switch. Unsubscribe also
// invalidates the endpoint so a failed remote cleanup cannot deliver user-visible content.
async function removeBackground(owner?: string) {
  const consent = await readPushConsent();
  let cleared = false;
  try {
    await clearPushConsent();
    cleared = true;
  } catch {}
  let unsubscribed = false;
  try {
    if ("serviceWorker" in navigator) {
      const worker = await navigator.serviceWorker.getRegistration();
      const sub = await worker?.pushManager?.getSubscription();
      unsubscribed = !sub || (await sub.unsubscribe());
    } else unsubscribed = true;
  } catch {}
  if (consent && consent.owner === owner)
    await callPush({ action: "revoke", device: consent.device }).catch(() => {});
  await closeReminderNotifications();
  if (!cleared && !unsubscribed)
    throw Error("Couldn't stop background notifications. Disable them in browser settings.");
  if (owner) await recordEndedPush(owner, consent);
}
async function recordEndedPush(owner: string, consent: PushConsent | null) {
  // Retain the last delivery across a switch back to open-app mode.
  await mutateReminder(reminderKey(owner), (state) => {
    const latest =
      consent?.owner === owner &&
      typeof consent.lastAt === "number" &&
      typeof consent.lastDay === "string" &&
      consent.lastAt > (state.lastAt ?? 0);
    return {
      ...state,
      mode: state.mode === "push" ? "off" : state.mode,
      ...(latest ? { lastAt: consent!.lastAt, lastDay: consent!.lastDay } : {}),
    };
  }).catch(() => {});
}
// Used on auth state change; don't call Supabase from its auth callback.
async function removeAfterAuthChange() {
  const consent = await readPushConsent();
  await clearPushConsent().catch(() => {});
  try {
    const worker = await navigator.serviceWorker?.getRegistration();
    const sub = await worker?.pushManager?.getSubscription();
    await sub?.unsubscribe();
  } catch {}
  await closeReminderNotifications();
  if (consent?.owner) await recordEndedPush(consent.owner, consent);
}

// Serialize consent changes across tabs, including logout, so an in-flight
// registration cannot recreate consent after a concurrent revocation.
async function withPushLock<T>(work: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request("lumora-push-consent-v1", work) : work();
}
export function subscribeBackground(
  owner: string,
  time: string,
  zone: string,
  local: ReminderState,
) {
  // Permission must be requested from the original user gesture.
  if (!pushConfigured() || !navigator.locks)
    return Promise.reject(Error("Background reminders need secure browser locking and HTTPS."));
  const permission =
    Notification.permission === "granted"
      ? Promise.resolve("granted")
      : Notification.requestPermission();
  return permission.then((result) => {
    if (result !== "granted") throw Error("Allow notifications in your browser first.");
    return withPushLock(() => registerBackground(owner, time, zone, local));
  });
}
export function revokeBackground(owner?: string) {
  return withPushLock(() => removeBackground(owner));
}
export function clearBackgroundAfterAuthChange() {
  return withPushLock(removeAfterAuthChange);
}
