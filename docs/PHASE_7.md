# Phase 7A — Mobile polish and release readiness

## Scope and privacy
- No database migration, secrets, billing, retry policies, provider quotas, model, or deployment channel changes in this phase.
- Keep the private adult developer pilot on its existing isolated origin. The public sample-only portfolio link remains separate.
- A real account still requires server verification. Offline navigation in a protected account may require reconnecting; the worker never caches private HTML, provider output, requests, or account data. Existing device progress and explicit cloud backup are unchanged.

## Mobile polish
- Start navigating immediately after local preferences hydrate, rather than waiting an extra 700 ms.
- Use a 512px optimized WebP rendition of the original Lumi artwork (41 KB instead of 1.3 MB); retain the original PNG in the repository.
- Show pending navigation in the tab bar without bypassing server authentication.
- Fit the chat and composer inside the dynamic viewport and reserved navigation space; allow conversation scroll independently of the composer. Keep source links, consent, diagnostics, timing, and reduced-motion support.
- Distinguish a confirmed offline browser and HTTP 503 provider unavailability. Never retry automatically or reserve a Gemini call for a known-offline chat.
- Offline cold launches display a static notice; reconnect to the same route. Do not interpret this as full offline authenticated reading.
- Correct installation messaging: successful installation is not necessarily the same as launching in standalone mode.

## Physical verification
Test from the existing Android home-screen app, not an in-app browser:
1. Reopen after refreshing the deployed app; confirm home-screen standalone mode and all five tabs.
2. In Lumi, submit a local/fallback question with live developer consent **off**; confirm input and send remain above the navigation and the reply is scrollable. Test keyboard and landscape. No live request is needed.
3. In Me, confirm the installed-mode label; if opening from Chrome, install if available and launch the icon rather than the URL.
4. Check selected theme, existing saved Blooms, garden readings and the reminder preference after closing/reopening.
5. Turn on airplane mode while viewing a page: offline status appears; no private content is cached. Cold reopen: static offline screen if service worker is active. Disable airplane mode and tap Try again. Verify account and existing progress return.

## Android app packaging (next release gate)
The existing React/TanStack application is an installable PWA; it is not a native APK. The standalone PWA uses a browser engine but normally has no address bar when launched from its own installed icon. Android packaging must not be represented as completed until a signed or test APK is built and tested on the physical device.

For a separate APK without the Chrome UI, evaluate a cloud-built Android wrapper against the existing stable HTTPS origins. Choose a native WebView wrapper only after proving Supabase email confirmation/recovery links, external source links, session/cookie isolation, install/update signing, and notification behavior. Keep a web demo for portfolio visitors; do not put service credentials inside the APK. Do not enable public live providers via packaging. Do not purchase a domain or Play account just to build/test an APK. No local Android Studio is needed if cloud CI is used. Direct APK testing and a Play Store release are separate gates.
