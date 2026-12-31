# Phase 9 — Lumi performance, relevant evidence, and Android palette continuity

## Scope
- The private Android APK v5 (0.4-pilot, `com.lumora.pilot.stable`) uses the unchanged permanent signer.
  Android inset colors and the existing reminder/recovery buttons continue the current web palette.
  The native-only change is on `feature/lumora-android-pilot`; it does not require redeploying the web UI.
- The web changes are on `feature/lumora-live-pilot` for the existing private pilot deployment.
  Do not deploy them to the public demo domain or alter provider admission, release channel, secrets,
  billing, model or durable quota policy. No database migration, local installation or additional
  paid provider is required.

## Intelligence / reliability
- Explicit summary / recommendation commands use an immediate deterministic local feed guide.
  The response is labelled local, reports publication dates and available original source links;
  sample cards are labelled samples and sensitive topics use the existing neutral source UI.
- Other questions still require the existing verified/allowlisted adult developer pilot and consent.
  Only positively matched source IDs (up to four) are sent, with previous cited sources preferred
  for follow-ups. Unrelated general-knowledge questions receive no arbitrary feed context.
  Server resolves trusted IDs and validates output references as before. Prior private-looking
  turns are excluded; the newest question remains subject to privacy gating.
- Recent conversation remains temporary and on the current chat screen, not a persistent AI memory.
- Gemini 429 and 503 responses trigger bounded in-instance cooldowns that respect Retry-After;
  subsequent blocked requests do not reserve provider quota or make a call. Client also observes
  cooldowns, gives honest feedback, and does not retry automatically. Durable quotas still apply
  across instances. Provider response time and availability are not guaranteed.
- Feed ranking uses diminishing interest weights, bounded publication recency, topic and publisher
  diversity, truthful goal/engagement reasons. Existing save/read/streak/storage schemas are untouched.

## Verification
- Node unit suite (including mock provider tests), TypeScript and safe Vercel build.
- Android release, unit tests, lint and pinned signer verification in GitHub Actions.
- No live paid/provider request was made by these tests.
- Owner testing: install APK over v4; switch all four color palettes and check system icons,
  reminder button, rotation, keyboard, Back, offline recovery and retained data. In native
  Android settings, verify native reminders still work. System navigation scrims and older
  Android opaque bars may differ slightly from the web gradient.
- After deploying to the existing private pilot: check Today feed, source dates, saving and Garden;
  use the local summary/recommendation with consent unchecked; confirm local label. Enable adult
  developer consent only for non-personal test questions. Ask one general question and a related
  follow-up; check truthful source attribution and response time. If Gemini is rate-limited,
  wait until the indicated cooldown; do not spam requests. No expectation that provider latency
  is guaranteed to fall.

## Deploy web changes
Use the existing Lumora Codespace and existing Vercel private pilot project only.
If there are uncommitted changes, stop and safeguard them before switching.
```bash
git fetch origin
git switch feature/lumora-live-pilot
git pull --ff-only
```
Check that Vercel CLI is linked to the existing private project `project-ticrr` (not
the public sample project), and that its production domain is `project-ticrr.vercel.app`.
Use the existing environment values, especially the pilot release channel; do not create
a new project, paste keys or change billing. If no automatic Git deployment is connected,
deploy the reviewed source using `npx vercel deploy --prod` from that linked project.
Do not deploy the local test artifacts built with synthetic test environment values.
