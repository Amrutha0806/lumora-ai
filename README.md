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
- Chat tab is explicitly a preview with a current-deck summary rather than invented answers.

## Verification

```bash
npm test
npm run typecheck
npm run build
```

Tests use mocked providers and no paid traffic. Browser/device walkthrough: complete onboarding; read Today cards; select a topic in Explore and check exact card and counter; save, refresh, open saved, unsave; check garden scores; test a new day; choose Learn More, skip animation, test perspective off; verify source link, live provider success and graceful errors using your own keys.

## Deployment status / limitations

This is a development baseline, not a production launch. Build requires a host that runs TanStack Start's server code (not static-only hosting). Before public live deployment, add authentication, database sync, trusted server-side article lookup, a durable shared rate limiter, and provider spend/quota controls. Current best-effort in-memory request limits are per runtime instance, not abuse-proof. Keep live credentials out of public demo deployments until these controls exist. No paid subscription was added.
GNews coverage and freshness depend on the provider/plan. Classification and deduplication are heuristic; no guarantee of balanced sources or perfect topic detection. For unsupported provider languages the feed uses English; Gemini receives the comfort-language preference. Regional news uses an entered region only; automatic location detection is not implemented. Notification time is stored, not scheduled. Live meme-style news, conversational Lumi, account sign-in, durable cloud storage, full language translation, polished custom plant artwork, and deployment are future work. Demo articles are illustrative, not verified current headlines.
