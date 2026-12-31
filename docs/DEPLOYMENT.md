# Phase 5A — deployment-ready PWA preview
The mobile-first Lumora React/TanStack Start application remains in its existing repository. The Vercel adapter builds a full-stack server function and static PWA files; it is not a static-only upload. Normal Codespaces development and the old local preview build remain intact. This is release preparation, not yet a verified hosted launch.

## Release channels
| Mode | Use | Authentication | News, AI, Web Push |
|---|---|---|---|
| `demo` (default deployment) | Shareable personal/non-commercial portfolio preview | Guest, local-device progress | Original educational samples and local guide; live providers/background delivery disabled |
| `beta` | Restricted, invited testers | Verified Supabase account, manual private backup and restore | Same sample content, live providers/background delivery disabled |
| `pilot` | Private, approved adult developer evaluation on a separate origin | Email-confirmed Supabase account from runtime UUID allowlist | GNews and Gemini independently enabled only by private runtime configuration and durable quotas; Web Push off |
| Existing development workflow | Approved developer tests only | Current Supabase setup | Separately authorized and capped pilot; never publish developer credentials |

The wrapper `npm run build:vercel` requires Node 24; it generates `.vercel/output/config.json`, a Node 24 server function and the PWA static output. The demo explicitly blanks both public auth settings even if present in local settings. Beta fails the build if the Supabase URL or browser-safe publishable key is missing or malformed. Demo and beta disable live provider calls in the compiled server; all hosted release channels disable background push enrollment. The private pilot must use a separate Vercel project (see [Phase 6 pilot](LIVE_PILOT.md)). The release UI labels sample content; demo client learning interactions do not contact the AI/news server. The five original sample topics now contain evergreen learning examples, not invented breaking-news events. Older saved sample snapshots remain labelled as samples. About & privacy explains local/cloud data, optional third-party location lookup, and delivery limitations.

## First deployment — demo
1. Use a personal Vercel Hobby account only (free tier, personal or non-commercial use, usage limits apply; [official documentation](https://vercel.com/docs/plans) and [terms](https://vercel.com/legal/terms)). Do not select a Pro trial, add billing, buy a custom domain, or connect a paid service. Vercel's generated HTTPS address is sufficient. Verify the current account plan before confirming deployment.
2. Deploy the **integration branch** `feature/lumora-intelligence` after the release commit. The original `main` is deliberately unchanged; do not use its old code for deployment or merge before testing. From the Lumora Codespace (not the BTS Castle workspace), check `git status` and safeguard any uncommitted work first.
3. Fetch and fast-forward the integration branch:
   ```bash
   git switch feature/lumora-intelligence
   git pull --ff-only origin feature/lumora-intelligence
   npm ci
   ```
4. In Codespaces, use `npx vercel login` if not signed in; complete the account authentication yourself. Then run `npx vercel --prod` from the correct project root. For a new project, select the personal Hobby scope, create/link only Lumora, and accept the supplied `vercel.json` framework/build/install settings. Keep default demo mode and no provider secrets. If choosing Git integration instead, select the integration branch as the production source before deployment, or use the CLI route to avoid deploying old main. Only link to the project belonging to the intended account. Do not upload .env files; the release wrapper also blocks browser-exposed provider credentials. The CLI uses `.vercelignore` to exclude private local configuration.
5. Copy the exact generated HTTPS project URL and run:
   ```bash
   node scripts/test-live-release.mjs https://YOUR-ACTUAL-URL.vercel.app/ demo
   ```
   Replace the placeholder. Confirm the project URL is the actual stable alias (not a temporary preview link). Review Vercel build/runtime logs; the final host is not yet proven merely because the local build passes.

## Installation and testing
On Nothing/Android: open stable URL in Chrome → browser menu → Install app/Add to Home screen, or use Me → Install on your phone when available. Launch from the home icon and confirm standalone display. Complete onboarding; change all themes, browse Today and Explore, read Classic/Fun/Deep/Professional explanations, save/open/unsave and check garden growth, refresh/relaunch, test Lumi's labelled local guide, check manual/optional location and open-app reminder. Visit About & privacy. Test degraded network/offline notice, narrow viewport and restart. Confirm no unexpected live provider traffic. iOS has browser/platform-specific install and notification support; actual device tests are pending.

## Invited account beta (later, after demo is verified)
Use a **separate** preview origin and only invited testers, not public signup. Confirm Supabase Authentication URL configuration and exact callbacks (`/auth/callback`, `/auth/callback?recovery=1`), email delivery, and admin invite/registration restrictions. Never disable confirmation just to make the demo work. Add only these Vercel build environment values in the beta project:
- `LUMORA_RELEASE_CHANNEL=beta`
- `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` copied privately from Lumora's dashboard.
Redeploy. All 9 protected routes must redirect when signed out; public login, callback, About stay accessible. Run the smoke test with `beta`. Test actual mail confirmation/recovery, two-account data isolation, backup/restore conflicts and logout on mobile. Have a clear operator contact/deletion process before invitations; no self-service account deletion yet. Demo progress is per origin; a separate beta domain will not automatically read demo local storage. Avoid migrating a user's guest data without explicit choice.

## Background and live activation are separate gates
The Phase 4B migration is in place, but no Edge sender or scheduler is activated. The release profiles intentionally disable enrollment. Do not simply set provider secrets in the public app; those profiles won't use them. After selecting a stable beta origin, review [the push activation guide](BACKGROUND_PUSH.md), implement the separate background-push release configuration, deploy the Edge function, set secrets privately, and verify closed-app physical delivery. Enable live news/AI only after reviewing provider rights/terms, billing and quotas as described in [the pilot guide](PROVIDER_PILOT.md). Free-tier access cannot be assumed appropriate for public live AI and current news. No new paid service is required to showcase the safe demo.

## Verification
`npm run typecheck`, `npm test`, `npm run build:vercel`, then `node scripts/test-vercel-output.mjs demo`. For beta, provide the existing browser-safe Supabase values in the build environment (local test: `LUMORA_RELEASE_CHANNEL=beta node --env-file=.env scripts/build-vercel.mjs`) then run `node scripts/test-vercel-output.mjs beta`. Both checks invoke the emitted handler with simulated HTTPS requests, validate no-store routes, PWA artifact presence and all four direct provider RPC fallbacks with fake runtime switches/identity; they do not replace real hosted HTTP or phone testing. No real API calls are required.
