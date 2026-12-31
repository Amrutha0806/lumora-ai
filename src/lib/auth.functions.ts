import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { verifiedAuthUser } from "./supabase.server";

export type AuthUser = { id: string; email: string | null };

// Only the minimal verified identity enters route context. Never serialize tokens.
export const getAuthUser = createServerFn({ method: "GET" }).handler(
  async (): Promise<AuthUser | null> => {
    setResponseHeader("Cache-Control", "private, no-store");
    try {
      return await verifiedAuthUser();
    } catch {
      // An unreachable or invalid auth service is not an authenticated session.
      return null;
    }
  },
);
