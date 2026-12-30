# Phase 4A — Optional daily Bloom reminders

Lumora now turns its existing time preference into an **on-device, open-app reminder**. In Me → Daily bloom time, choose Morning (07:30), Afternoon (13:00), Night (20:30) or Custom time. Select Off (default), In-app, or System notification. System notification requests browser permission only after the user explicitly chooses it; use Send test notification to check the device. The generic, silent message never exposes news titles, names or account data on a lock screen. Notification taps open the fixed /today route and retain normal route authentication.

## Timing and privacy
- Uses the device's current local time zone, recalculated when the page becomes visible/focused and during checks. No location permission or geolocation lookup is needed.
- A reminder can be claimed during the 30-minute window starting at the chosen time, truncated at local midnight. No late catch-up. Browsers may throttle or suspend hidden pages, so delivery is best-effort, not exact. In-app mode requires a visible page; system mode can work from a hidden page if the browser keeps it running. If unavailable, a visible page can show an in-app nudge instead.
- When today's deck is complete, no reminder is claimed. A durable per-account, per-browser/origin daily receipt and 18-hour minimum gap avoid repeat delivery, including travel and repeated local hours. The 18-hour minimum can also intentionally skip a day following a large time-zone or schedule change. A skipped daylight-saving time is not backfilled.
- Web Locks serialize local storage state updates across same-origin tabs. The receipt is written before attempting delivery, so a failed notification is not repeatedly sent. Browsers without secure storage/locking support cannot enable automatic scheduling. Test notifications have a separate 30-second cooldown and do not consume the day's reminder.
- Opt-in and delivery receipts are separate from the learning preference backup. Existing users and guest imports are off by default; restoring a cloud backup can change the preferred time, not grant notification permission or opt in a new device. Separate accounts have separate local reminder state. Disabling closes Lumora's outstanding tagged notifications on the current browser. On sign-out the app stops the signed-in reminder engine and attempts to close displayed notifications. Clearing browser data removes local settings.
- Uses the existing static-only service worker cache, not a push subscription. No database changes, provider requests, background jobs, additional dependencies or paid service.

## Physical preview checklist
1. Sign in on the private HTTPS preview. Verify Off is the default in Me → Daily bloom time.
2. Select System notification and allow permission from a direct click. Use Send test notification. Verify the notification on the phone/desktop and tap it; Today should open. Denial must leave an understandable message and In-app remains available.
3. Choose a time within the current local 30-minute delivery window; enable In-app, keep the app visible and wait up to a minute. A subtle Lumi banner should appear if today's deck is unfinished. Dismiss it and reload; the same day must not notify again.
4. Verify time, time zone, mode and previous delivery state after refresh. Turn Off, log out, and test a second account when available. Test different device/browser, permission revocation, and a real Android installed PWA.
5. Restore saved preferences; the opted-in mode must not be copied to another device.

## Local automated checks
`npm run typecheck`, `npm test`, `npm run build`. The optional browser smoke script `scripts/test-reminder-browser.mjs` uses an isolated Chromium profile, a credential-free demo production build/preview and no real account data; configure both VITE_SUPABASE variables as empty for that test. Run `node scripts/test-reminder-browser.mjs http://127.0.0.1:5177` while that preview is running. It does not prove phone OS display behavior.

## Phase 4B — closed-app push, still pending
A sleeping or closed website cannot reliably run a scheduled page timer, and the service worker is event-driven. Real closed-app reminders require Web Push (opt-in push subscriptions, server-held VAPID key, private owner/device-scoped subscription storage, revocation on logout, a timezone-aware scheduled worker with durable daily deduplication and bounded retries, provider endpoint validation, rate/cost limits, secure deployment origin, and physical device tests). Evaluate free scheduling/hosting quotas and implement that on a stable HTTPS origin; no payment or public subscription is activated here. Do not label Phase 4A as dependable background delivery. See https://developer.mozilla.org/en-US/docs/Web/API/Push_API.

### Phase 4A checkpoint verification
TypeScript, demo and configured production builds, all 34 automated tests (10 new reminder tests), and configured production HTTP checks (9 protected routes redirecting to login, 2 public auth routes returning 200 with no-store) passed. The isolated Chromium smoke attempt was blocked before opening the app because this environment's chromium launcher points to a missing executable. The browser smoke script is syntax-checked but its UI workflow and real OS notification delivery remain unverified. Use the manual checklist before release.
