import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { getSupabaseServerClient } from "@/services/supabase.server";

export type AuthUser = { id: string; email: string | null };

export const getAuthUser = createServerFn({ method: "GET" }).handler(async (): Promise<AuthUser | null> => {
  setResponseHeader("Cache-Control", "private, no-store");
  const supabase = getSupabaseServerClient();
  // getUser validates identity with Supabase Auth, not with untrusted cookie contents.
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
});
