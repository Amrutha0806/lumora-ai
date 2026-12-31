import { spawnSync } from "node:child_process";
import { releaseEnvironment } from "./release-config.mjs";
import { readFileSync, existsSync } from "node:fs";
import { parseEnv } from "node:util";

// Refuse browser-exposed credentials loaded from Vite's local production env files too.
const localEnv = Object.assign(
  {},
  ...[".env", ".env.local", ".env.production", ".env.production.local"]
    .filter((file) => existsSync(file))
    .map((file) => parseEnv(readFileSync(file, "utf8"))),
);
try {
  releaseEnvironment({ ...localEnv, ...process.env, LUMORA_RELEASE_CHANNEL: "demo" });
  const env = releaseEnvironment(process.env);
  console.log(
    "Building Lumora " +
      env.VITE_LUMORA_RELEASE_CHANNEL +
      " (Web Push off; provider access runtime-gated).",
  );
  const result = spawnSync(process.execPath, ["./node_modules/vite/bin/vite.js", "build"], {
    env,
    stdio: "inherit",
  });
  process.exitCode = result.status ?? 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
