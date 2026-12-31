// Browser-safe project settings only. Missing both values enables the standalone demo.
// A partial or invalid configuration must never silently bypass account protection.
export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL ?? "";
export const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? "";
export const accountRequired =
  ["beta", "pilot"].includes(import.meta.env.VITE_LUMORA_RELEASE_CHANNEL ?? "") ||
  Boolean(supabaseUrl || supabasePublishableKey);
export const accountConfigured =
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(supabaseUrl) &&
  /^sb_publishable_[A-Za-z0-9_-]+$/.test(supabasePublishableKey);
