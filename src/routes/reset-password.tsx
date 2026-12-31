import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Lumi } from "@/components/Lumi";
import { redirect } from "@tanstack/react-router";
import { requireBrowserSupabase } from "@/lib/supabase-client";

export const Route = createFileRoute("/reset-password")({
  beforeLoad: ({ context }) => {
    if (!context.authUser) throw redirect({ to: "/login", replace: true });
  },
  component: ResetPassword,
});
function ResetPassword() {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (password !== confirmation) return setError("Passwords do not match.");
    setBusy(true);
    try {
      const supabase = requireBrowserSupabase();
      const { error: authError } = await supabase.auth.updateUser({ password });
      if (authError) throw authError;
      const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
      if (signOutError) throw signOutError;
      window.location.replace("/login");
    } catch {
      setError("Unable to update the password. Request a fresh recovery link if needed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="min-h-dvh flex flex-col justify-center items-center gap-5 px-5 py-10">
      <Lumi size={100} />
      <h1 className="text-2xl font-semibold">Choose a new password</h1>
      <form onSubmit={submit} className="glass rounded-3xl p-5 w-full max-w-sm space-y-4">
        <label className="block text-sm">
          New password
          <input
            type="password"
            minLength={8}
            maxLength={128}
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full glass rounded-xl p-3 mt-1"
          />
        </label>
        <label className="block text-sm">
          Confirm password
          <input
            type="password"
            minLength={8}
            maxLength={128}
            required
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            className="w-full glass rounded-xl p-3 mt-1"
          />
        </label>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <button
          disabled={busy}
          className="w-full grad-primary text-primary-foreground rounded-2xl py-3 font-semibold disabled:opacity-50"
        >
          {busy ? "Saving…" : "Update password"}
        </button>
      </form>
    </main>
  );
}
