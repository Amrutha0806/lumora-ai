import { redirect } from "@tanstack/react-router";
import type { AuthUser } from "./auth.functions";

export function requireAuth({ context }: { context: { authUser: AuthUser | null } }) {
  if (!context.authUser) throw redirect({ to: "/login", replace: true });
}
