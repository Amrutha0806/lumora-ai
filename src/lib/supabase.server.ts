import process from "node:process";
import { isPrivatePilot } from "./release-channel";
import { verifiedPilotIdentity } from "./pilot-access";
import { createServerClient } from "@supabase/ssr";
import {
  getCookies,
  getRequestUrl,
  setCookie,
  setResponseHeader,
} from "@tanstack/react-start/server";
import { accountConfigured, supabaseUrl, supabasePublishableKey } from "./supabase-config";

// New instance per request. Do not share user sessions between requests.
export function getSupabaseServerClient() {
  if (!accountConfigured) return null;
  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookieOptions: { path: "/", sameSite: "lax", secure: getRequestUrl().protocol === "https:" },
    cookies: {
      getAll: () => Object.entries(getCookies()).map(([name, value]) => ({ name, value })),
      setAll: (cookies, headers) => {
        for (const { name, value, options } of cookies) setCookie(name, value, options);
        for (const [name, value] of Object.entries(headers ?? {})) setResponseHeader(name, value);
        setResponseHeader("Cache-Control", "private, no-store");
      },
    },
  });
}

export async function verifiedAuthUser(requirePilot = false) {
  const supabase = getSupabaseServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  if (
    (isPrivatePilot || requirePilot) &&
    !verifiedPilotIdentity(data.user, process.env.LUMORA_PILOT_USER_IDS)
  )
    return null;
  return { id: data.user.id, email: data.user.email ?? null };
}
