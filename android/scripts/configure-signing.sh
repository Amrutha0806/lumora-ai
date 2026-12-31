#!/usr/bin/env bash
# Run interactively in the owner's Lumora Codespace, NOT in CI or ChatGPT.
set -euo pipefail
umask 077
repo=Amrutha0806/lumora-ai
dir="$HOME/.local/share/lumora-signing"
key="$dir/lumora-pilot.p12"
trap 'unset LUMORA_SIGNING_PASSWORD confirm' EXIT
[[ -t 0 ]] || { echo "Run this interactively in your Codespaces terminal."; exit 1; }
for command in gh keytool base64 sha256sum; do command -v "$command" >/dev/null || { echo "Missing $command"; exit 1; }; done
# Do not create a new key until we can read the existing repository signing configuration.
pinned="$(gh variable list --repo "$repo" --json name,value --jq '.[] | select(.name == "LUMORA_SIGNING_CERT_SHA256") | .value')"
names="$(gh secret list --repo "$repo" --app actions --json name --jq '.[].name')"
mkdir -p "$dir"
chmod 700 "$dir"
if [[ ! -f "$key" ]]; then
  if [[ -n "$pinned" ]] || grep -qxE 'LUMORA_SIGNING_KEYSTORE_B64|LUMORA_SIGNING_PASSWORD' <<<"$names"; then
    echo "Signing is already configured or partially configured. Restore your ORIGINAL private keystore to $key; do not generate another."
    exit 1
  fi
  echo "Creating a permanent key for Lumora only."
  echo "Choose a unique password of at least 16 characters and save it in your private password manager."
  read -rsp 'New signing password: ' LUMORA_SIGNING_PASSWORD; echo
  read -rsp 'Confirm signing password: ' confirm; echo
  [[ "${#LUMORA_SIGNING_PASSWORD}" -ge 16 && "$LUMORA_SIGNING_PASSWORD" == "$confirm" ]] || { echo "Password too short or confirmation mismatch."; exit 1; }
  unset confirm
  export LUMORA_SIGNING_PASSWORD
  keytool -genkeypair -storetype PKCS12 -keystore "$key" -alias lumora -keyalg RSA -keysize 3072 -validity 10000 \
    -dname "CN=Lumora Android Pilot" -storepass:env LUMORA_SIGNING_PASSWORD -keypass:env LUMORA_SIGNING_PASSWORD
else
  echo "Reusing existing private keystore. No new signing identity will be created."
  read -rsp 'Existing signing password: ' LUMORA_SIGNING_PASSWORD; echo
  export LUMORA_SIGNING_PASSWORD
fi
chmod 600 "$key"
cert="$(keytool -exportcert -storetype PKCS12 -keystore "$key" -alias lumora -storepass:env LUMORA_SIGNING_PASSWORD | sha256sum)"
digest="${cert%% *}"
[[ "$digest" =~ ^[0-9a-f]{64}$ ]]
if [[ -n "$pinned" && "${pinned,,}" != "$digest" ]]; then
  echo "Certificate mismatch! Refusing to replace the pinned signing identity."
  exit 1
fi
if [[ -z "$pinned" ]]; then
  if grep -qxE 'LUMORA_SIGNING_KEYSTORE_B64|LUMORA_SIGNING_PASSWORD' <<<"$names"; then
    echo "Existing secrets have no certificate pin. Refusing to overwrite them; review signing setup first."
    exit 1
  fi
  gh variable set LUMORA_SIGNING_CERT_SHA256 --repo "$repo" --body "$digest"
fi
base64 -w0 "$key" | gh secret set LUMORA_SIGNING_KEYSTORE_B64 --app actions --repo "$repo"
printf '%s' "$LUMORA_SIGNING_PASSWORD" | gh secret set LUMORA_SIGNING_PASSWORD --app actions --repo "$repo"
unset LUMORA_SIGNING_PASSWORD
echo "Lumora signing configured. Public certificate SHA-256: $digest"
echo "Keep a secure private backup of $key and its password. Codespaces can expire."
echo "Never commit, share, or paste the key or password into chat. You may now rerun the signing build."
