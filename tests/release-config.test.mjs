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
  assert.throws(() => releaseEnvironment(options), /Beta or pilot requires/);
  assert.throws(
    () => releaseEnvironment({ ...options, VITE_SUPABASE_PUBLISHABLE_KEY: "sb_secret_example" }),
    /Beta or pilot requires/,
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
    /must be demo, beta or pilot/,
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

test("hosted pilot is explicit, requires public auth configuration and does not enable runtime switches by default", () => {
  const options = {
    LUMORA_RELEASE_CHANNEL: "pilot",
    VITE_SUPABASE_URL: "https://test.supabase.co",
    VITE_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_example",
  };
  assert.throws(() => releaseEnvironment({ LUMORA_RELEASE_CHANNEL: "pilot" }), /requires/);
  const inactive = releaseEnvironment(options);
  assert.equal(inactive.VITE_LUMORA_RELEASE_CHANNEL, "pilot");
  assert.equal(inactive.LUMORA_LIVE_PILOT, "0");
  assert.equal(inactive.LUMORA_GEMINI_DEVELOPER_TEST, "0");
  const active = releaseEnvironment({
    ...options,
    LUMORA_LIVE_PILOT: "1",
    LUMORA_GNEWS_PILOT: "1",
    VITE_LUMORA_PUSH_ORIGIN: "https://example.com",
    VITE_LUMORA_PUSH_PUBLIC_KEY: "test",
  });
  assert.equal(active.LUMORA_LIVE_PILOT, "1");
  assert.equal(active.LUMORA_GNEWS_PILOT, "1");
  assert.equal(active.LUMORA_GEMINI_DEVELOPER_TEST, "0");
  assert.equal(active.VITE_LUMORA_PUSH_ORIGIN, "");
  assert.equal(active.VITE_LUMORA_PUSH_PUBLIC_KEY, "");
});
