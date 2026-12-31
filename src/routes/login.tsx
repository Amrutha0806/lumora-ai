import { createFileRoute, redirect, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { accountConfigured, accountRequired } from "@/lib/supabase-config";
import { isPrivatePilot } from "@/lib/release-channel";
import { getAuthUser } from "@/lib/auth.functions";
import { Lumi } from "@/components/Lumi";
import { requireBrowserSupabase } from "@/lib/supabase-client";

export const Route = createFileRoute("/login")({
  beforeLoad: ({ context }) => {
    if (context.authUser) throw redirect({ to: "/", replace: true });
  },
  component: Login,
});

function Login() {
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const changeMode = (next: typeof mode) => {
    setMode(next);
    setPassword("");
    setError("");
    setMessage("");
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = requireBrowserSupabase();
      const callback = new URL("/auth/callback", window.location.origin);
      if (mode === "forgot") {
        callback.searchParams.set("recovery", "1");
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: callback.toString(),
        });
        if (authError) throw authError;
        setMessage("If this address has an account, check your email for a password reset link.");
      } else if (mode === "signup") {
        if (isPrivatePilot) throw Error("Private pilot does not offer signup");
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { emailRedirectTo: callback.toString() },
        });
        if (authError) throw authError;
        if (data.session) window.location.replace("/");
        else
          setMessage("Check your inbox for your confirmation link, then open it in this browser.");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (authError) throw authError;
        if (isPrivatePilot && !(await getAuthUser())) {
          await supabase.auth.signOut({ scope: "local" });
          setError(
            "This account is not approved for the private developer pilot. Check email confirmation or contact the project owner.",
          );
          return;
        }
        window.location.replace("/");
      }
    } catch {
      setError(
        mode === "login"
          ? "Couldn’t sign in. Check your credentials and email confirmation."
          : mode === "signup"
            ? "Couldn’t create your account. Check your details and try again."
            : "Couldn’t request a reset link. Try again later.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (!accountConfigured)
    return (
      <main className="min-h-dvh flex flex-col items-center justify-center gap-5 px-6 text-center">
        <Lumi size={112} />
        <h1 className="text-xl font-semibold">Cloud accounts are unavailable</h1>
        <p className="text-sm text-muted-foreground">
          {accountRequired
            ? "Account configuration needs attention."
            : "This is an unconfigured demo. Your progress stays on this device."}
        </p>
        <Link to="/about" className="text-sm text-primary underline">
          About &amp; privacy
        </Link>
        {!accountRequired && (
          <Link to="/" className="text-primary underline">
            Open demo
          </Link>
        )}
      </main>
    );
  return (
    <main className="min-h-dvh flex flex-col justify-center items-center px-5 py-10">
      <div className="w-full max-w-sm flex flex-col items-center gap-5">
        <Lumi size={112} mood="happy" />
        <div className="text-center">
          <h1 className="text-3xl font-semibold">
            {mode === "signup"
              ? "Grow with Lumora ✨"
              : mode === "forgot"
                ? "Reset your password"
                : "Welcome to Lumora ✨"}
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            {mode === "signup"
              ? "Create your personal knowledge garden."
              : mode === "forgot"
                ? "We'll send a secure link to your email."
                : isPrivatePilot
                  ? "Private developer pilot · approved, verified accounts only."
                  : "Sign in to your little corner of curiosity."}
          </p>
        </div>
        <form onSubmit={submit} className="glass rounded-3xl p-6 shadow-soft w-full space-y-4">
          <label className="block text-sm font-medium">
            Email
            <input
              type="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="block w-full rounded-xl glass px-3 py-3 mt-1 outline-none focus:ring-2 focus:ring-primary"
            />
          </label>
          {mode !== "forgot" && (
            <label className="block text-sm font-medium">
              Password
              <input
                type="password"
                maxLength={128}
                required
                minLength={mode === "signup" ? 8 : undefined}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                className="block w-full rounded-xl glass px-3 py-3 mt-1 outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="text-sm text-muted-foreground">
              {message}
            </p>
          )}
          <button
            type="submit"
            disabled={busy}
            className="w-full grad-primary text-primary-foreground rounded-2xl py-3 font-semibold shadow-soft disabled:opacity-50"
          >
            {busy
              ? "One moment…"
              : mode === "signup"
                ? "Create account"
                : mode === "forgot"
                  ? "Send reset link"
                  : "Sign in"}
          </button>
          {mode === "login" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => changeMode("forgot")}
              className="block mx-auto text-sm text-primary"
            >
              Forgot password?
            </button>
          )}
        </form>
        {(!isPrivatePilot || mode !== "login") && (
          <button
            type="button"
            disabled={busy}
            onClick={() => changeMode(mode === "login" ? "signup" : "login")}
            className="text-sm font-medium text-primary"
          >
            {mode === "login" ? "New here? Create an account" : "Back to sign in"}
          </button>
        )}
        <Link to="/about" className="text-xs text-muted-foreground underline">
          About &amp; privacy
        </Link>
      </div>
    </main>
  );
}
