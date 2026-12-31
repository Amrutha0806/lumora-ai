# Lumora — Android Phase 8 (native daily reminders)

An independently installed Android APK using the existing Lumora React interface in a
native Android WebView. This is a private developer prototype, not a full native
reimplementation or a public/Play Store release.

## Build and install

Run the workflow on the reviewed branch `feature/lumora-android-pilot`. It compiles a
non-debuggable release APK, runs policy unit tests and release lint, verifies alignment and
signs with the owner's permanent Lumora certificate. The certificate is pinned by SHA-256.
No installable artifact is uploaded if signing configuration or verification fails.

### One-time signing setup (owner only)

In the existing Lumora Codespace, switch to the reviewed Android branch and run:

```bash
git fetch origin
git switch feature/lumora-android-pilot || git switch --track origin/feature/lumora-android-pilot
git pull --ff-only
bash android/scripts/configure-signing.sh
```

The script needs GitHub CLI with repository Actions-secret/variable write access and Java
`keytool`. Enter a unique password privately at its hidden prompt; never paste the password
or keystore into chat or commit it. It stores the PKCS12 key outside Git in
`~/.local/share/lumora-signing/lumora-pilot.p12` and sends only the required two encrypted
repository secrets to GitHub Actions. The public certificate fingerprint is pinned as the
repository variable `LUMORA_SIGNING_CERT_SHA256`. Make a secure owner-controlled backup of
the key file and password before deleting your Codespace. If this setup has already started,
reuse the original key and password; never replace a pinned identity. If GitHub denies
permissions, stop and ask for help rather than sharing a token.

After configuration, rerun the failed build job on the reviewed commit. Successful runs
upload `lumora-pilot-android-stable`, containing only the verified APK, APK SHA-256, public
signing certificate SHA-256 and build commit. The workflow accepts only the Android feature
branch. Keep signing credentials out of all Vercel/environment/frontend configuration.

### Safe first installation and future updates

The original Phase 7B APK (`com.lumora.pilot`, label **Lumora Pilot**, version code 1) used an
ephemeral CI key that cannot be recovered. The new stable private APK
(`com.lumora.pilot.stable`, label **Lumora**, version code 2) installs side by side.
Do not uninstall or overwrite the old app before backing up and restoring its data.
Keep the PWA and old APK as a fallback until the stable app is tested.

1. Use the original app's Me → Back up to cloud, confirming replacement only if this is
   your latest desired progress.
2. Install the new signed APK with Android's normal per-source install permission. Open
   **Lumora**, sign in with the same verified account, then restore the cloud backup explicitly.
3. Verify saved Blooms, theme, garden and reading progress before retiring the old APK.
4. For each future stable APK, keep the application ID and pinned signing certificate
   unchanged and increment `versionCode` in `android/app/build.gradle.kts`. Never distribute
   an unsigned/debug APK or an APK signed by another key as an update.
5. For the physical in-place upgrade test, install the signed higher-version APK without
   uninstalling the stable APK and check the session, preferences, saved Blooms and garden
   remain available without a cloud restore.

No local SDK, paid service, provider credential or Vercel configuration change is required.
The PWA and the public sample demo remain unchanged.

## Data and accounts

The APK connects only to the existing private HTTPS origin
`https://project-ticrr.vercel.app/`. It has a separate app sandbox from Chrome/PWA, so do
not expect an existing browser session, progress or theme to appear automatically.
1. On the existing Phase 7B APK (or PWA if it has your latest progress), sign in and back up your latest desired progress in Me.
2. Launch the APK and authenticate with your existing approved verified email/password.
3. Complete initial preferences as necessary, then Me → Restore from cloud → Confirm restore.
   Never overwrite an existing good cloud backup from the fresh APK.
4. The APK continues using the same explicit backup/restore mechanism, not automatic sync.
5. Sign-out, quota, consent, approved-account admission and provider access remain enforced
   by the existing web app/backend. No Gemini requests are needed for this gate.

Email verification/recovery PKCE is browser-context-specific. Initial signup is disabled
in the private pilot. For password recovery, use the native **Reset password in browser**
button on the sign-in screen and start/complete the whole flow in that browser. Then sign in
again in the APK. Do not start recovery inside the WebView or copy confirmation codes/links
into the app. Verified App Links and direct in-app email callbacks are intentionally deferred.
No cloud auth settings were changed.

## Security boundaries

- Only the exact developer pilot HTTPS host (default HTTPS port) loads as a main WebView page.
  User-initiated external HTTPS links are passed to the system browser; unsafe schemes,
  unexpected redirects, credential-bearing authorities and unrelated subframe navigations are blocked.
- No injected JavaScript bridge, file/content URL access, insecure TLS override, cleartext
  traffic, geolocation permission, microphone/camera permission, downloaded-file access
  or push service. Android notifications and boot rescheduling now
  use only the explicit native permissions described below. JS/DOM storage are enabled only to support
  the existing web UI.
- Device backups/transfers disabled for the native sandbox; cloud backup stays explicit.
- WebView renderer termination and network errors return to a native retry screen. The wrapper
  does not cache private authenticated HTML itself. Cold offline access still needs the existing
  web offline handling and authentication.
- The PWA is unchanged. Its install/reminder copy may still appear in the APK; system Web Push
  and native location detection remain separate. Native reminders are available as described below.
- The original Phase 7B APK has a temporary debug key. The stable Phase 7C release must
  use the owner-managed key and pinned certificate; signing fails closed if either is missing
  or mismatched. No signing private keys are committed to Git.

## Physical test gate (no live Gemini)
- Install and open from launcher; no Chrome address bar; verify keyboard, safe insets and Back.
- Sign in with existing verified account. Try sign-out; Back must not expose prior account data.
- Restore the cloud backup explicitly; confirm saved Blooms, theme, reading history.
- All five tabs, Bloom reader, save/unsave, sample/local Lumi reply with adult consent unchecked.
- Leave app and reopen; ensure session/preferences persist. Tap a legitimate source link: system
  browser should open, Back should return to Lumora. Do not use private or live AI queries.
- Airplane mode while open, cold relaunch and recovery after reconnect; no deletion of progress.
- Confirm password reset button opens browser login (do not trigger unnecessary email recovery).
- Android's current System WebView must be installed/enabled. This APK does not require opening
  Chrome for Lumora itself; external sources and account recovery deliberately use a browser.

Actual Android execution, source link behavior, recovery, notification behavior and data retention
require physical testing. A verified release signature and compilation are not proof of those behaviors.
Phase 7B passed the owner’s eleven phone checks. Phase 7C owner testing passed cloud restore
and in-place version 2 → version 3 update with session, Blooms, theme and Garden preserved.


## Phase 8 — native Android daily Bloom reminders

Version 0.3-pilot (version code 4) uses the same stable package and signing certificate.
Install as an update, never uninstall first. Existing WebView storage and account data stay intact.

- Open **Me → Android Bloom reminders** (native button below the web tabs), or long-press
  the Lumora launcher icon and choose **Reminders**. The native screen works without internet.
- Reminders are off initially. Choose a local time and tap **Enable / save reminder**; allow
  Android notifications if prompted. A test notification is independent of the daily schedule.
- The reminder is a generic device-local opt-in, not account-specific; it stays on after
  sign-out until disabled. Set the web/PWA reminder mode to Off to avoid duplicate reminders.
  No content from authentication, news, chat, reading history or account preferences goes into it.
- Uses an inexact, one-shot RTC_WAKEUP alarm with a local-time daily reschedule. Android can
  defer delivery during Doze/battery restrictions; it is not an exact clock alarm. Duplicate
  alarms for the same local date, too-late alarms and previous-day alarms are suppressed.
- Reschedule on normal reboot after unlock, device clock/time-zone changes and APK replacement;
  opening the app repairs missing schedules. Force-stop may suspend alarms until opened again.
  No foreground service, push subscription, exact-alarm permission, wake lock or battery exemption.
- Only Android notification permission (runtime on Android 13+) and normal boot permission
  were added. The settings activity and receiver are not exported. The launcher shortcut
  opens only the local settings UI; all user-controlled enable/test actions require interaction.
- Existing PWA and Vercel/Supabase backend are unchanged. No provider credentials or usage.
- Automatic JVM policy tests cover next-date scheduling, duplicates, stale/late alarms and DST.
  Actual notifications/reboot behavior require physical Android verification.

### Phase 8 physical test checklist

1. Install v4 over v3; verify session, saved Blooms, theme and Garden without restoring.
2. Open native settings from Me and long-press launcher shortcut. Verify default off and time picker.
3. Allow notification permission when enabling. Send test; tap it to open Lumora. It must not
   modify reading progress or the scheduled time.
4. Pick a time a few minutes ahead; save, close/switch away normally (not force-stop), and wait.
   Android may delay the reminder. Verify a generic notification and next day's schedule.
5. Turn off reminders, then verify there is no active schedule. Change time, re-enable, reboot,
   unlock, and check the saved local time and next reminder; revoke permission and confirm
   blocked state. Restore your desired time and permission at the end.
6. Verify all five web tabs, Android Back, offline recovery and original source links still work.


## Phase 9 — matching Android chrome

Version 0.4-pilot (version code 5), same package/signature. Native inset backgrounds and
the existing reminder/recovery buttons continue the current web palette gradient at
the top and bottom of the WebView. Status/navigation icon contrast follows Sakura,
Ocean, Cosmic or Nature. On API 26–29 the opaque system bars use representative edge
colors. Modern Android/OEM navigation scrims may still vary. The existing safe insets
and card layout are unchanged.

A foreground-only, read-only WebView check reads exclusively the top-level trusted
origin's allowlisted data-palette name. No JS interface, arbitrary code from the page,
account information, credentials or web storage are accessed. The most recent palette
name is cached for native loading chrome only. No settings or reminder data changed.
Verify all palettes, loading/retry, keyboard, Back gesture, reminder screen and update
data preservation on the phone; actual visual fidelity requires physical testing.

## Phase 10 – stability candidate (v6)

Install v6 over v5 with the existing pinned certificate and application ID. The
native root is responsible for system-bar, cutout and keyboard padding on Android
11+; handled insets are consumed so embedded web content doesn't pad twice.
Repeated identical insets no longer request layout. Pending navigation timers are
cancelled when a page loads or fails. The four original palette gradients, approved
origin, WebView restrictions, reminder schedule and account-storage scope remain
unchanged. Check cutouts, keyboard, navigation, reminder settings and an in-place
upgrade on the actual phone before approving the release candidate.
