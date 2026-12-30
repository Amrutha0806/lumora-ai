// Run once inside a private Codespace. Never print or commit the private values.
import { createECDH, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
const key = createECDH("prime256v1");
key.generateKeys();
const publicKey = key.getPublicKey().toString("base64url");
const raw = key.getPrivateKey();
const privateKey = Buffer.concat([Buffer.alloc(32 - raw.length), raw]).toString("base64url");
writeFileSync(
  ".env.push.local",
  [
    "LUMORA_VAPID_PUBLIC_KEY=" + publicKey,
    "LUMORA_VAPID_PRIVATE_KEY=" + privateKey,
    "LUMORA_PUSH_CRON_SECRET=" + randomBytes(32).toString("base64url"),
    "",
  ].join("\n"),
  { flag: "wx", mode: 0o600 },
);
console.log(
  "Created private .env.push.local (ignored by Git). Transfer values only through secret settings.",
);
