#!/usr/bin/env bash
# CI only. Never fall back to a temporary debug certificate.
set -euo pipefail
umask 077
if [[ -z "${LUMORA_SIGNING_KEYSTORE_B64:-}" || -z "${LUMORA_SIGNING_PASSWORD:-}" || -z "${LUMORA_SIGNING_CERT_SHA256:-}" ]]; then
  echo "::error::Stable Lumora signing is not configured. Complete android/scripts/configure-signing.sh in the owner's Codespace, then rerun this job."
  exit 1
fi
expected="${LUMORA_SIGNING_CERT_SHA256,,}"
[[ "$expected" =~ ^[0-9a-f]{64}$ ]] || { echo "::error::Invalid pinned certificate SHA-256"; exit 1; }
tools="${ANDROID_HOME:?Android SDK missing}/build-tools/36.0.0"
work="$(mktemp -d "${RUNNER_TEMP:-/tmp}/lumora-signing.XXXXXX")"
trap 'rm -rf -- "$work"' EXIT
printf '%s' "$LUMORA_SIGNING_KEYSTORE_B64" | base64 --decode > "$work/signer.p12"
unset LUMORA_SIGNING_KEYSTORE_B64
# Check public certificate before signing, and APK signer again after signing.
cert="$(keytool -exportcert -storetype PKCS12 -keystore "$work/signer.p12" -alias lumora -storepass:env LUMORA_SIGNING_PASSWORD | sha256sum)"
[[ "${cert%% *}" == "$expected" ]] || { echo "::error::Keystore certificate does not match the pinned Lumora certificate"; exit 1; }
unsigned=app/build/outputs/apk/release/app-release-unsigned.apk
test -f "$unsigned"
"$tools/zipalign" -f -P 16 4 "$unsigned" "$work/aligned.apk"
"$tools/apksigner" sign --ks "$work/signer.p12" --ks-type PKCS12 --ks-key-alias lumora \
  --ks-pass env:LUMORA_SIGNING_PASSWORD --key-pass env:LUMORA_SIGNING_PASSWORD \
  --out "$work/signed.apk" "$work/aligned.apk"
unset LUMORA_SIGNING_PASSWORD
"$tools/zipalign" -c -P 16 4 "$work/signed.apk"
"$tools/apksigner" verify --verbose --print-certs "$work/signed.apk" > "$work/verification.txt"
cat "$work/verification.txt"
mapfile -t signers < <(sed -nE 's/^Signer #[0-9]+ certificate SHA-256 digest: ([0-9a-fA-F]+)$/\1/p' "$work/verification.txt")
[[ "${#signers[@]}" == 1 && "${signers[0],,}" == "$expected" ]] || { echo "::error::Wrong APK signing certificate"; exit 1; }
"$tools/aapt" dump badging "$work/signed.apk" > "$work/badging.txt"
grep -F "package: name='com.lumora.pilot.stable'" "$work/badging.txt"
version="$(sed -nE "s/.*versionCode='([0-9]+)'.*/\1/p" "$work/badging.txt")"
[[ "$version" =~ ^[0-9]+$ && "$version" -ge 2 ]]
if grep -q '^application-debuggable' "$work/badging.txt"; then
  echo "::error::Refusing to distribute a debuggable app"
  exit 1
fi
# Only verified release files are ever uploaded.
mkdir -p artifacts
apk="lumora-pilot-v${version}.apk"
cp "$work/signed.apk" "artifacts/$apk"
(
  cd artifacts
  sha256sum "$apk" > SHA256SUMS.txt
  printf '%s\n' "${GITHUB_SHA:?GitHub commit missing}" > BUILD_COMMIT.txt
  printf '%s\n' "$expected" > SIGNING_CERT_SHA256.txt
)
