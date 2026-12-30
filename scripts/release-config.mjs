// The deployment wrapper only accepts intentional, non-provider release channels.
export function releaseEnvironment(env) {
  const channel = env.LUMORA_RELEASE_CHANNEL ?? "demo";
  if (!["demo", "beta"].includes(channel))
    throw Error("LUMORA_RELEASE_CHANNEL must be demo or beta.");
  // No legacy browser-exposed provider secrets may enter a release build.
  for (const [key, value] of Object.entries(env)) {
    if (
      key.startsWith("VITE_") &&
      /(?:GNEWS|GEMINI|SECRET|PRIVATE|SERVICE_ROLE)/i.test(key) &&
      value
    )
      throw Error("Remove browser-exposed provider or server credentials before building.");
  }
  if (
    channel === "beta" &&
    (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(env.VITE_SUPABASE_URL ?? "") ||
      !/^sb_publishable_[A-Za-z0-9_-]+$/.test(env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ""))
  )
    throw Error("Beta requires both valid browser-safe Supabase settings.");
  return {
    ...env,
    LUMORA_DEPLOY_TARGET: "vercel",
    VITE_LUMORA_RELEASE_CHANNEL: channel,
    VITE_SUPABASE_URL: channel === "beta" ? env.VITE_SUPABASE_URL : "",
    VITE_SUPABASE_PUBLISHABLE_KEY: channel === "beta" ? env.VITE_SUPABASE_PUBLISHABLE_KEY : "",
    VITE_LUMORA_PUSH_ORIGIN: "",
    VITE_LUMORA_PUSH_PUBLIC_KEY: "",
    LUMORA_LIVE_PILOT: "0",
    LUMORA_GNEWS_PILOT: "0",
    LUMORA_GEMINI_DEVELOPER_TEST: "0",
  };
}
