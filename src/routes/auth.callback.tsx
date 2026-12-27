import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Lumi } from "@/components/Lumi";
import { requireBrowserSupabase } from "@/lib/supabase-client";

export const Route = createFileRoute("/auth/callback")({ component: AuthCallback });

function AuthCallback() {
  const started = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    async function confirm() {
      try {
        const params = new URLSearchParams(window.location.search);
        const code = params.get("code");
        const recovery = params.get("recovery") === "1";
        if (!code)
          throw new Error(
            "This link is invalid or expired. Request a new link and open it in the same browser.",
          );
        const { error: authError } =
          await requireBrowserSupabase().auth.exchangeCodeForSession(code);
        if (authError) throw authError;
        // Only fixed same-origin destinations are accepted.
        window.location.replace(recovery ? "/reset-password" : "/");
      } catch {
        setError(
          "We couldn't confirm this link. Please request a new link and open it in the browser where you started.",
        );
      }
    }
    void confirm();
  }, []);
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center gap-5 px-6 text-center">
      <Lumi size={100} />
      <h1 className="text-xl font-semibold">
        {error ? "Link couldn't be confirmed" : "Confirming your account…"}
      </h1>
      {error && (
        <>
          <p role="alert" className="text-sm text-muted-foreground max-w-xs">
            {error}
          </p>
          <Link to="/login" className="text-primary">
            Back to sign in
          </Link>
        </>
      )}
    </main>
  );
}
