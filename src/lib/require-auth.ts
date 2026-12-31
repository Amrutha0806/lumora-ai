import { redirect } from "@tanstack/react-router";
import { accountRequired } from "./supabase-config";
import type { AuthUser } from "./auth.functions";

// An explicitly unconfigured deployment is a local/demo experience only.
// Configured or misconfigured accounts require a server-verified identity.
export function requireAuth({ context }: { context: { authUser: AuthUser | null } }) {
  if (accountRequired && !context.authUser) throw redirect({ to: "/login", replace: true });
}
