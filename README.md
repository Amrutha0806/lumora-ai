# Lumora ✨

A mobile-first personalized knowledge companion. Lumi turns news into a small daily collection of flashcards (Blooms), with optional article-grounded explanations and a curiosity garden.

## Run locally / GitHub Codespaces

Use Node.js 22.18+ (Node 24 recommended).

```bash
npm ci
cp .env.example .env
npm run dev
```

Set the keys only in your local `.env`, or in the host's **server** environment:

- `GNEWS_API_KEY` — your GNews key.
- `GEMINI_API_KEY` — your Google AI Studio key.
- `GEMINI_MODEL` — a Gemini model enabled for your account (default: gemini-2.5-flash; adjust if unavailable).
  Never commit actual keys. Do not use `VITE_` variables for secrets. If using older browser-exposed keys, revoke/rotate them. Provider keys alone do not enable live traffic. Live use is restricted to an explicitly configured private pilot; see `docs/PROVIDER_PILOT.md`. Without pilot access the app presents labelled sample news or source-only explanations; no credentials are needed for unit tests.

## Phase 1: intelligence foundation

- One shared news feed for Today, Explore, and reader; article ID links instead of mismatched static indexes. Topic-specific flashcard counters in Explore.
- Source URL/date, headline deduplication, category ranking with diversity, two recommended cards and the rest under Explore more.
- Learn More calls Gemini on the server, with structured validation, preferences, evidence-limited prompt, opt-in perspective section, typewriter display, instant-read option and labelled source-only fallback.
- Local-device saved article snapshots and once-per-day engagement (+1 open, +3 read, +10 save; unsaving removes +10). Independent topic plant growth; points represent engagement, not knowledge mastery.
- Existing Lumi asset, themes, onboarding, navigation and soft animation retained.
## Phase 2: Lumi intelligence

- Multi-turn Gemini chat uses recent messages, chosen learning style, language, career focus and source-backed daily/saved stories; returned source numbers are validated. Chat history is not persisted by Lumora. Provider processing still applies; avoid private information.
- Optional Fun-mode original text meme captions for suitable live stories; sensitive stories remain factual. Original headline and publisher link stay visible. No external meme images or image API required.
- Optional explicit browser location detection with BigDataCloud reverse geocoding; coordinates and device IP are sent to that provider only after the user requests detection. Lumora stores only a region label; manual entry and global-only modes remain available. Regional search matches city/state terms and prefers regional matches when deduplicating.
- Career and purpose choices gently influence recommendations independently of earned garden points. Telugu can be selected as a comfort language; unsupported news-provider languages fall back to English.
- Chat, memes and Deep Blooms share the same best-effort instance quota. The server uses validated structured responses and explicit local fallbacks.

## Phase 3A: phone installation and safe public demo

- Web app manifest and two home-screen icons converted from the existing Lumi artwork; standalone display mode and a Settings install control with a browser-menu alternative.
- The production service worker caches only the offline notice and icon. It never caches private settings, personalized HTML, news, or AI results.
- Public builds serve sample news and local fallbacks by default. Phase 3C replaces the build-time-only guard with fail-closed verified-account pilot authorization, server-only trusted evidence and durable usage limits; no public unrestricted provider traffic.
- The preferred notification time is used by the optional Phase 4A open-app reminder engine. The guarded Phase 4B Web Push implementation is inactive pending stable HTTPS deployment and pilot testing. See [daily reminders](docs/DAILY_REMINDERS.md) and [background push](docs/BACKGROUND_PUSH.md).

## Phase 3B: unified account authentication and backup

- Configured deployments use server-verified email/password accounts, PKCE confirmation, recovery and protected routes. Unconfigured builds preserve a local guest/demo experience. No hardcoded project credentials; see `docs/SUPABASE_AUTH.md`.
- Reuses the existing `lumora_profiles` table. Both RLS and revision/size-limit migrations are applied to the Lumora project. Back up and restore preferences, saved Blooms and learning progress with explicit confirmation and revision checks; no blind automatic overwrites. Account-local data stays separate from guest data. Guest import is explicit, and local browser storage is not encrypted.
- Static PWA and provider production demo boundaries are preserved. Dynamic responses are private/no-store. Live email and two-account verification, account deletion and background notifications are still pending.

## Phase 3C: safe provider foundation

- Shared, durable DB-backed quota slots for GNews/Gemini, explicit approved adult developer pilot, fail-closed behavior and bounded recent news metadata. The approved pilot is **disabled by default**; no secret keys are committed and no real provider requests were made.
- Deep Bloom, meme and Lumi chat endpoints now accept article IDs only; server-fetched evidence and canonical citations replace untrusted client text. Expired or missing stories fall back to source summaries. Original UI, learning modes and saved progress remain intact.
- GNews free-tier content is delayed, and provider terms do not automatically permit all public uses. Gemini free-tier terms restrict public consumer use and handling of personal data. Approved private evaluation only until plan/eligibility and content rights are confirmed; no paid subscription or trial added. See `docs/PROVIDER_PILOT.md` for secrets, switches, limits and remaining live checks.

## Verification

```bash
npm test
npm run typecheck
npm run build
```

Tests use mocked providers and no paid traffic. Browser/device walkthrough: complete onboarding; read Today cards; select a topic in Explore and check exact card and counter; save, refresh, open saved, unsave; check garden scores; test a new day; choose Learn More, skip animation, test perspective off; verify source link, live provider success and graceful errors using your own keys. Phase 2: ask a follow-up question in Lumi, open an actual cited source, test missing keys, choose Fun and open suitable/sensitive stories, deny then allow location permission, edit detected region manually, change language and career preferences.

## Deployment status / limitations

This is a development baseline, not a production launch. Build requires a host that runs TanStack Start's server code (not static-only hosting). Before enabling a broader live deployment, verify provider terms/rights, actual project quotas and billing settings, real Auth and two-account separation, live pilot flows, background cleanup and notification behavior. Keep public portfolio deployments in demo mode unless those conditions are satisfied. No paid subscription was added.
GNews coverage and freshness depend on the provider/plan. Classification and deduplication are heuristic; no guarantee of balanced sources or perfect topic detection. For unsupported provider languages the feed uses English; Gemini receives the comfort-language preference. Regional detection needs permission, HTTPS and the third-party lookup; regional coverage depends on provider data. Notification time is scheduled on-device while the app is open; closed-app push is implemented but inactive pending deployment and live testing. Live authenticated account testing, automatic conflict-aware sync, full language translation, polished custom plant artwork, and deployment are future work. Live-provider and phone verification are still pending. Demo articles are illustrative, not verified current headlines.

## Phase 5A — release-ready PWA preview

Build the installable, full-stack Vercel preview with `npm run build:vercel` (Node 24). The default portfolio demo needs no account or live provider credentials; the separate invited account beta requires both browser-safe Supabase settings. Both use clearly labelled educational samples, local guidance and open-app reminders, with public live providers and Web Push disabled. Follow [deployment and physical testing](docs/DEPLOYMENT.md). The integration branch stays separate from main until tested. Hosted deployment, actual phone installation and closed-app delivery are not yet verified.

## Phase 10 — Android private pilot release candidate

The Phase 9 intelligence and theme improvements are followed by layout,
feed-request, quota-feedback, Android lifecycle and install-instruction polish.
See [Phase 10 verification and sharing boundaries](docs/PHASE_10.md).
The native app is a signed Android WebView host for the hosted learning UI,
not a fully offline or unrestricted public consumer AI app. For a portfolio,
share the separately deployed sample-only demo and redact personal account
information in screenshots. The private signed pilot remains developer testing
only; phone regression and live AI latency tests must be completed before final
approval.
