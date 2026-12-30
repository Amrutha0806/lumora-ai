import { createContext, useContext, useEffect, type ReactNode } from "react";
import type { AuthUser } from "./auth.functions";
import { accountConfigured } from "./supabase-config";
import { getSupabase } from "./supabase-client";
import { clearBackgroundAfterAuthChange } from "./push-client";

type Account = { configured: boolean; user: AuthUser | null };
const Auth = createContext<Account>({ configured: false, user: null });

// Account identity comes from the verified server route, not an unverified browser cache.
export function AccountProvider({
  children,
  user,
}: {
  children: ReactNode;
  user: AuthUser | null;
}) {
  useEffect(() => {
    if (!user) return;
    const client = getSupabase();
    if (!client) return;
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((event, session) => {
      if (window.location.pathname === "/auth/callback") return;
      if (event === "SIGNED_OUT" || (event === "SIGNED_IN" && session?.user.id !== user.id)) {
        // Reload to discard the previous user's React Query and preference state.
        void clearBackgroundAfterAuthChange().finally(() =>
          window.location.replace(session ? "/" : "/login"),
        );
      }
    });
    return () => subscription.unsubscribe();
  }, [user?.id]);

  return <Auth.Provider value={{ configured: accountConfigured, user }}>{children}</Auth.Provider>;
}
export const useAccount = () => useContext(Auth);
