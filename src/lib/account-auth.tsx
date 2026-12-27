import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { accountConfigured, getSupabase } from "./supabase-client";

type Account = { configured: boolean; loading: boolean; user: User | null; unavailable: boolean };
const Auth = createContext<Account>({
  configured: false,
  loading: false,
  user: null,
  unavailable: false,
});
export function AccountProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<Account>({
    configured: accountConfigured,
    loading: accountConfigured,
    user: null,
    unavailable: false,
  });
  useEffect(() => {
    let alive = true;
    const client = getSupabase();
    if (!client) {
      setAuth({
        configured: accountConfigured,
        loading: false,
        user: null,
        unavailable: accountConfigured,
      });
      return;
    }
    const timer = setTimeout(() => {
      if (alive) setAuth((p) => (p.loading ? { ...p, loading: false, unavailable: true } : p));
    }, 8000);
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => {
      if (alive) {
        clearTimeout(timer);
        setAuth({
          configured: true,
          loading: false,
          user: session?.user ?? null,
          unavailable: false,
        });
      }
    });
    return () => {
      alive = false;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
  }, []);
  return <Auth.Provider value={auth}>{children}</Auth.Provider>;
}
export const useAccount = () => useContext(Auth);
