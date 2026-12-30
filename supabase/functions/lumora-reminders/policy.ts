// Shared Edge validation, kept separate for offline tests.
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const B64 = /^[A-Za-z0-9_-]+$/;
export function validOrigin(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.origin === value &&
      !url.port &&
      /^[a-z0-9.-]+$/.test(url.hostname) &&
      url.hostname.includes(".") &&
      value.length <= 255
    );
  } catch {
    return false;
  }
}
export function validEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    if (
      url.href !== value ||
      url.protocol !== "https:" ||
      url.port ||
      url.username ||
      url.password ||
      url.search ||
      url.hash
    )
      return false;
    if (!/^\/[A-Za-z0-9_~./%-]+$/.test(url.pathname)) return false;
    return (
      (url.hostname === "fcm.googleapis.com" && /^\/(fcm\/send|wp)\/.+/.test(url.pathname)) ||
      (url.hostname === "updates.push.services.mozilla.com" &&
        /^\/wpush\/v[12]\/.+/.test(url.pathname)) ||
      (url.hostname === "web.push.apple.com" && url.pathname.length > 1)
    );
  } catch {
    return false;
  }
}
export function validKey(value: unknown, size: number): value is string {
  if (typeof value !== "string" || !B64.test(value) || value.length !== Math.ceil((size * 8) / 6))
    return false;
  try {
    const bytes = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    return bytes.length === size && (size !== 65 || bytes.charCodeAt(0) === 4);
  } catch {
    return false;
  }
}
export function validZone(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 80) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: value }).format();
    return true;
  } catch {
    return false;
  }
}
export type Registration = {
  device: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  zone: string;
  time: string;
  suppress: boolean;
};
export function parseRegistration(x: unknown): Registration | null {
  if (!x || typeof x !== "object") return null;
  const a = x as Record<string, unknown>;
  if (
    typeof a.device !== "string" ||
    !UUID.test(a.device) ||
    !validEndpoint(a.endpoint) ||
    !validKey(a.p256dh, 65) ||
    !validKey(a.auth, 16) ||
    !validZone(a.zone) ||
    typeof a.time !== "string" ||
    !TIME.test(a.time) ||
    typeof a.suppress !== "boolean"
  )
    return null;
  return {
    device: a.device,
    endpoint: a.endpoint,
    p256dh: a.p256dh,
    auth: a.auth,
    zone: a.zone,
    time: a.time,
    suppress: a.suppress,
  };
}
export function parseAllowlist(raw: string): string[] {
  const ids = [
    ...new Set(
      raw
        .split(",")
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
  return ids.length >= 1 && ids.length <= 20 && ids.every((s) => UUID.test(s)) ? ids : [];
}
export function reminderPayload(id: string) {
  // No headlines, account, location, links or arbitrary text in push message.
  return JSON.stringify({ version: 1, device: id, kind: "daily-bloom" });
}
