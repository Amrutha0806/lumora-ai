import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
// Deliberately reject secret and service-role keys. Only publishable client configuration.
export const accountConfigured =
  typeof url === "string" &&
  /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url) &&
  typeof key === "string" &&
  key.startsWith("sb_publishable_");
let client: SupabaseClient | null = null;
export function getSupabase() {
  if (!accountConfigured || typeof window === "undefined") return null;
  return (client ??= createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  }));
}
