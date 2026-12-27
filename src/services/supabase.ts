import { createBrowserClient } from "@supabase/ssr";
import { supabaseUrl, supabasePublishableKey } from "./supabase-config";

// Lazy initialization keeps browser-only storage out of SSR.
export function getSupabaseBrowserClient() {
  if (typeof window === "undefined") throw new Error("Browser Supabase client used on the server");
  return createBrowserClient(supabaseUrl, supabasePublishableKey, {
    auth: { detectSessionInUrl: false },
    cookieOptions: { path: "/", sameSite: "lax", secure: window.location.protocol === "https:" },
  });
}
