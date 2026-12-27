import { createBrowserClient } from "@supabase/ssr";
import { accountConfigured, supabaseUrl, supabasePublishableKey } from "./supabase-config";

export { accountConfigured } from "./supabase-config";

export function getSupabase() {
  if (!accountConfigured || typeof window === "undefined") return null;
  return createBrowserClient(supabaseUrl, supabasePublishableKey, {
    auth: { detectSessionInUrl: false, flowType: "pkce" },
    cookieOptions: { path: "/", sameSite: "lax", secure: window.location.protocol === "https:" },
  });
}
export function requireBrowserSupabase() {
  const client = getSupabase();
  if (!client) throw Error("Cloud accounts are not configured correctly.");
  return client;
}
