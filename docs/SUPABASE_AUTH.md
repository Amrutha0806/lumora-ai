# Lumora unified authentication

The integration branch combines the verified intelligence/PWA branch with PKCE login, signup, email confirmation, password recovery, sign-out and server-verified route protection from the parallel auth branch. Use this branch, not the older feature/supabase-auth branch. The main branch has not been changed.

## Local or Codespaces configuration

Use Node.js 22.18+ and npm. Set the two browser-safe public values in the ignored .env (copy .env.example). Never add a secret/service_role key to VITE_ variables. Provider secrets are server-only and public production builds continue to block live GNews/Gemini calls until their authorization, durable quota and trusted evidence checks are implemented.

- VITE_SUPABASE_URL: the Lumora project's API URL.
- VITE_SUPABASE_PUBLISHABLE_KEY: the project's enabled publishable key.
- Both absent: deliberately unconfigured guest/demo mode, local-only progress. A partial or invalid configuration fails closed.
- Both valid: all app, splash, onboarding and Bloom routes require an identity verified by Supabase Auth. The password reset route always requires a signed-in session. Login and callback are public.

In the Supabase dashboard, under Authentication > URL Configuration:
- Site URL: the actual HTTPS deployment origin.
- Redirect URLs: that origin with /auth/callback and /auth/callback?recovery=1. For Codespaces, allow the **actual forwarded HTTPS origin**, not a guessed wildcard; for local testing use the actual loopback port.
- Keep email confirmation enabled. PKCE links must be opened in the same browser/profile that requested them. Google's OAuth provider is not configured and remains deferred.

Auth cookies are shared between browser and server via @supabase/ssr. The server creates a client per request and verifies identity with getUser; tokens never enter route context. Dynamic responses are private/no-store and the service worker caches only static offline resources. Configure the hosting CDN not to cache any auth/application SSR response. These route checks do not authorize future paid-provider endpoints; those still need their own server-side verification and shared quota.

## Database migrations

These migrations are already applied on the Lumora project:
- 20261227161358_create_lumora_profiles_with_rls.sql
- 20261227162723_version_lumora_profiles.sql

Do not rerun manually. The existing owner-scoped table is reused, not duplicated. Authenticated users can read their own backup and write only permitted columns; anonymous access is denied, the database controls revision and timestamp, and a 512 KiB database limit bounds stored preferences (the app applies a stricter 480 KiB limit). The client validates backup input/output and uses optimistic version checks. Profile backups remain **explicit manual backup/restore** rather than last-write-wins automatic sync; local and guest progress are separate, with an explicit guest import option. Browser storage is not encrypted. Cloud chat history is not stored.

## Verification

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run dev
node scripts/test-auth-routes.mjs http://localhost:5173
```

Run the smoke script against a configured instance, using the actual port. It expects nine protected routes to redirect to /login and two public routes to return HTTP 200; it also verifies no-store cache headers. Before launch, complete the real-email signup and confirmation, login, reload, sign-out, recovery, two-account ownership and restore/update-conflict walkthrough on a trusted HTTPS preview. Do not claim live auth or two-user isolation passed until tested. Neither anonymous nor mocked checks substitute for that walkthrough.
