# Lumora authentication

The project is connected to the existing lumora-ai Supabase project. The browser uses only its public publishable API key. Never use a service role or secret key in frontend code.

## Configure email links and optional Google OAuth
In the Supabase dashboard, open Authentication > URL Configuration:
- Set Site URL to the actual deployed Lumora origin.
- Allow `https://YOUR-LUMORA-HOST/auth/callback` and `https://YOUR-LUMORA-HOST/auth/callback?recovery=1`.
- For Codespaces, use its actual forwarded HTTPS preview origin and the same paths; for local testing permit http://localhost:3000/auth/callback and http://localhost:3000/auth/callback?recovery=1 (substitute the actual Vite port).
- Enable the Email provider; keep email confirmation enabled. Supabase's standard PKCE confirmation/recovery links should be opened in the browser that requested them. Do not disable confirmation just for convenience.
- Google OAuth is deferred until Google credentials and redirect URIs are configured.

## Checks
Use Node.js 22 or newer and npm (the checked-in package-lock.json is authoritative). Run npm ci, npx tsc --noEmit, npm run build, npm run dev. Run `node scripts/test-auth-routes.mjs http://localhost:5173` with the actual dev server origin to verify anonymous redirects. Using two test accounts, confirm signup, sign-in/out, refresh, direct access to /today /explore /garden /lumi /me /bloom /onboarding when signed out, password recovery, and cross-account preference isolation. Existing pre-auth local storage is retained under its original key but not automatically attached to a new account, preventing unintended cross-user data transfer.

User preference data is scoped to the authenticated user. RLS, not client route checks, is the database authorization boundary. If a cloud read fails, the app keeps account-specific browser preferences and reports that sync is unavailable. Account-scoped pending changes are retained for retry when Lumora reopens. Concurrent edits from different devices currently use last-write-wins.

The migration 20261227161358_create_lumora_profiles_with_rls.sql was applied to the connected Lumora project. Do not rerun it against that project manually.
