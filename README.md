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
  Never commit actual keys. Do not use `VITE_` variables for secrets. If using older browser-exposed keys, revoke/rotate them. Without either key the app gracefully presents clearly labelled sample news or source-only explanations; no credentials are needed for unit tests.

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
- Public production builds intentionally serve sample news and source-only/local fallbacks, even if provider environment variables are present. Live provider access remains available for development. Do not expose a development server publicly with live credentials. Phase 3B must replace this build-time guard with authenticated, durable quota-protected provider endpoints before live deployment.
- The preferred notification time remains stored only; Settings explicitly says background notifications are not enabled.

## Phase 3B1: account backups

- Optional browser-side Supabase email/password signup, email confirmation, sign-in and sign-out in Settings. Guest mode stays available. The auth client is initialized only on the browser; server rendering does not load personal account data.
- Separate local storage namespaces for guest and each account. A user can explicitly copy guest progress into their signed-in account. Signing out hides that account's device data from guest UI; browser storage is not encrypted, so shared devices should be handled carefully.
- Back up and restore preferences, saved Bloom snapshots and learning progress with explicit confirmation. This is intentional, versioned **manual** synchronization, not automatic cross-device merge; revision checks prevent blind overwrites. Chat messages and API keys are not included.
- Reviewed SQL setup: `docs/supabase-account-bootstrap.sql`. Do not run it on the wrong project. It creates an ownership-protected, RLS-enabled backup table with no anonymous access and a size bound. Database application, live sign-in, email delivery and two-account RLS verification are still pending.
- Configuration: set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the local/hosting environment before building. These are browser-safe project settings, not secret keys. Configure Supabase Auth Site URL and allowed redirects for the actual deployment origin and `/me` (plus local dev if needed). Keep email verification enabled. Never add secret/service-role keys to browser variables. With no public configuration, the app stays in guest mode.
- Production provider endpoints remain blocked until trusted article lookup, verified server authentication and a durable quota guard are ready. Background notifications, password recovery, automatic conflict-aware merge and account deletion still require implementation.

## Verification

```bash
npm test
npm run typecheck
npm run build
```

Tests use mocked providers and no paid traffic. Browser/device walkthrough: complete onboarding; read Today cards; select a topic in Explore and check exact card and counter; save, refresh, open saved, unsave; check garden scores; test a new day; choose Learn More, skip animation, test perspective off; verify source link, live provider success and graceful errors using your own keys. Phase 2: ask a follow-up question in Lumi, open an actual cited source, test missing keys, choose Fun and open suitable/sensitive stories, deny then allow location permission, edit detected region manually, change language and career preferences.

## Deployment status / limitations

This is a development baseline, not a production launch. Build requires a host that runs TanStack Start's server code (not static-only hosting). Before public live deployment (the production build currently blocks live provider calls), add authentication, database sync, trusted server-side article lookup, a durable shared rate limiter, and provider spend/quota controls. Current best-effort in-memory request limits are per runtime instance, not abuse-proof. Keep live credentials out of public demo deployments until these controls exist. No paid subscription was added.
GNews coverage and freshness depend on the provider/plan. Classification and deduplication are heuristic; no guarantee of balanced sources or perfect topic detection. For unsupported provider languages the feed uses English; Gemini receives the comfort-language preference. Regional detection needs permission, HTTPS and the third-party lookup; regional coverage depends on provider data. Notification time is stored, not scheduled. Account sign-in, durable cloud storage, full language translation, polished custom plant artwork, and deployment are future work. Live-provider and phone verification are still pending. Demo articles are illustrative, not verified current headlines.
