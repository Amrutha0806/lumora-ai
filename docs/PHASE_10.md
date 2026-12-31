# Phase 10 — release candidate polish

Baseline: Phase 9 private web pilot and signed Android v5. This is a **private
developer pilot**, not a general public AI release.

## Changes

- A single viewport-sized shell with an independent scroll region and an in-flow
  five-tab bar. Router scroll restoration handles back/forward and new navigation;
  tapping the currently active tab returns its primary scroll area to the top.
- Preserve the four palettes, mascot, gradients, card tint and shadows. Avoid
  per-card live backdrop-blur compositing in the scrolling app shell. This removes
  an expensive effect but is not a measured speed or battery claim. Cosmic Night
  uses dark system input widgets. No changes to user data formats.
- Wait for stored preferences and a settled region before fetching news; suppress
  offline and in-flight refresh requests. Feed queries use normalized language,
  region and account scope. Preserve Unicode marks in supported region names.
- Recognize the signed Android wrapper's existing user-agent marker for
  installation **instructions only**. It confers no authorization.
- Explain quota limits and pause repeated failed live requests briefly on the
  client. No changes to Gemini models, provider quotas, authorization, consent,
  server-side evidence or service credentials. Failed provider requests may
  still use quota. No changes to cloud backup/restore or account separation.
- The Android v6 candidate independently avoids duplicated inset handling and
  releases finished page-load timers. It keeps the same signer and package ID.

## Release checks (local and physical)

Run `npm test`, `npm run typecheck`, and `npm run build:vercel` with the demo
channel and a synthetic non-live pilot configuration. Android CI runs release
assembly, unit tests, lint and pinned-certificate verification. These checks
cannot verify real phone layout, power use, backend configuration or provider
latency. Do not claim those as passed before the device test.

1. Back up progress using Me. Install signed v6 over v5; do not uninstall.
2. Scroll Today, Explore and Garden to their final cards. Switch tabs and check
   heading visibility; test Back and keyboard opening/closing in Lumi.
3. Switch all four palettes and check native bars and app background; reopen
   the app and confirm the palette and saved progress persist.
4. Confirm app mode is shown in Me. Test native reminders and the existing
   reminder configuration after upgrading.
5. Check the local guide, offline message, reconnect and source links. Verify
   the account stays protected. Never cache personalized pages for offline use.
6. With explicit existing adult developer consent, test one non-personal live
   educational question and one related follow-up after the quota resets.
   Verify the Live AI label, timing and source relevance. No rapid retries.

## Portfolio / sharing boundary

Lumora is an original mobile-first knowledge companion: five daily Blooms,
source-linked reporting, personalized learning styles, a curiosity garden,
encrypted-in-transit account access, explicit cloud backups, and Android
reminders. Stack: React, TypeScript, TanStack Start, Vite, Tailwind CSS, Supabase,
Vercel, and a small native Android Java WebView host. Provider calls are gated
on server-verified pilot membership and durable quotas.

For a portfolio, use screenshots with personal email redacted and the separate
public **sample-only** preview. Describe the distinction between sample content
and live developer testing. Do not distribute the private-pilot APK as a public
consumer product or imply that Gemini/GNews access is unrestricted. A wider
release still requires permitted provider plans/content rights, privacy and
account lifecycle review, physical regression checks and a distribution decision.

## Security review (2026-12-31)

Supabase's security advisor reported four informational RLS-with-no-policy
findings on provider/push tables. These are intentional server-only tables:
a read-only grants inspection confirmed no anon, authenticated or PUBLIC table
grants on those four. Do not add client policies to silence the findings.
The advisor also reported leaked-password checking disabled; Supabase documents
this at https://supabase.com/docs/guides/auth/password-security as a Pro-and-above
feature. No subscription, Auth setting or database schema was changed. Use unique
strong credentials for the private pilot and revisit password protection before
a wider account-based launch.
