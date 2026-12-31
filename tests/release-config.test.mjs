import test from "node:test";
import assert from "node:assert/strict";
import { releaseEnvironment } from "../scripts/release-config.mjs";
test("demo is intentionally account-free and provider/push disabled even with inherited settings", () => {
  const env = releaseEnvironment({
    VITE_SUPABASE_URL: "https://test.supabase.co",
    VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
    LUMORA_LIVE_PILOT: "1",
    LUMORA_GNEWS_PILOT: "1",
    LUMORA_GEMINI_DEVELOPER_TEST: "1",
    VITE_LUMORA_PUSH_PUBLIC_KEY: "test",
    VITE_LUMORA_PUSH_ORIGIN: "https://example.com",
  });
  assert.equal(env.VITE_LUMORA_RELEASE_CHANNEL, "demo");
  assert.equal(env.VITE_SUPABASE_URL, "");
  assert.equal(env.VITE_SUPABASE_PUBLISHABLE_KEY, "");
  assert.equal(env.LUMORA_LIVE_PILOT, "0");
  assert.equal(env.LUMORA_GNEWS_PILOT, "0");
  assert.equal(env.LUMORA_GEMINI_DEVELOPER_TEST, "0");
  assert.equal(env.VITE_LUMORA_PUSH_PUBLIC_KEY, "");
  assert.equal(env.VITE_LUMORA_PUSH_ORIGIN, "");
});
test("beta rejects incomplete or non-public credentials, but retains valid public auth config", () => {
  const options = { LUMORA_RELEASE_CHANNEL: "beta", VITE_SUPABASE_URL: "https://test.supabase.co" };
  assert.throws(() => releaseEnvironment(options), /Beta requires/);
  assert.throws(
    () => releaseEnvironment({ ...options, VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_example" }),
    /Beta requires/,
  );
  const valid = releaseEnvironment({
    ...options,
    VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  });
  assert.equal(valid.VITE_SUPABASE_URL, options.VITE_SUPABASE_URL);
  assert.equal(valid.VITE_SUPABASE_PUBLISHABLE_KEY, "sb_publishable_example");
  assert.equal(valid.LUMORA_LIVE_PILOT, "0");
});
test("release rejects unsupported channels and browser-exposed private provider keys", () => {
  assert.throws(
    () => releaseEnvironment({ LUMORA_RELEASE_CHANNEL: "production" }),
    /must be demo or beta/,
  );
  assert.throws(
    () => releaseEnvironment({ VITE_GNEWS_API_KEY: "fixture" }),
    /Remove browser-exposed/,
  );
  assert.throws(
    () => releaseEnvironment({ VITE_SUPABASE_SERVICE_ROLE_KEY: "fixture" }),
    /Remove browser-exposed/,
  );
});
