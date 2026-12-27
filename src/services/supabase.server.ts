import { createServerClient } from "@supabase/ssr";
import { getCookies, getRequestUrl, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { supabaseUrl, supabasePublishableKey } from "./supabase-config";

// Always instantiate per request; never share an authenticated server client.
export function getSupabaseServerClient() {
  const secure = getRequestUrl().protocol === "https:";
  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookieOptions: { path: "/", sameSite: "lax", secure },
    cookies: {
      getAll: () => Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
      setAll: (cookies) => {
        for (const { name, value, options } of cookies) setCookie(name, value, options);
        setResponseHeader("Cache-Control", "private, no-store");
      },
    },
  });
}
