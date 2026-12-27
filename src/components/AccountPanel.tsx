import { useState, useRef } from "react";
import { useAccount } from "@/lib/account-auth";
import { useLumora } from "@/lib/lumora-store";
import { getSupabase } from "@/lib/supabase-client";
import { decodeBackup, GUEST_STORAGE_KEY, PreferencesSchema } from "@/lib/account-backup";
import { readCloudBackup, writeCloudBackup } from "@/lib/cloud-backup";

const button =
  "w-full rounded-2xl px-4 py-2.5 text-sm font-medium transition active:scale-[0.99] disabled:opacity-50";
const input =
  "w-full glass rounded-2xl px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary";

export function AccountPanel() {
  const { configured, user, unavailable } = useAccount();
  const { prefs, hydrated, replacePrefs } = useLumora();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirm, setConfirm] = useState<"backup" | "restore" | "import" | null>(null);
  const [hasBackup, setHasBackup] = useState<boolean | null>(null);
  // Capture the current auth identity before each async operation. A change of account
  // remounts this panel via the root provider key.
  const inFlight = useRef(false);

  async function run(work: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setMessage("");
    try {
      await work();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  async function authenticate(e: React.FormEvent) {
    e.preventDefault();
    await run(async () => {
      const client = getSupabase();
      if (!client) throw Error("Cloud accounts are not available.");
      const credentials = { email: email.trim(), password };
      setPassword("");
      if (mode === "signup") {
        const { data, error } = await client.auth.signUp({
          ...credentials,
          options: { emailRedirectTo: new URL("/me", window.location.origin).href },
        });
        if (error) throw Error("Couldn't create an account. Check the details and try again.");
        if (!data.session) setMessage("Check your email to confirm your account, then sign in.");
      } else {
        const { error } = await client.auth.signInWithPassword(credentials);
        if (error)
          throw Error("Couldn't sign in. Check your email, password and email confirmation.");
      }
    });
  }
  async function backup() {
    if (!user) return;
    await run(async () => {
      const old = await readCloudBackup(user.id);
      // For an existing backup require explicit confirmation against a known version
      // rather than overwriting a newer version after a network or account change.
      if (old && !confirm) {
        setHasBackup(true);
        setPending({ revision: old.revision, updated_at: old.updated_at });
        setConfirm("backup");
        return;
      }
      if (old && (!pending || old.revision !== pending.revision)) {
        setConfirm(null);
        setPending(null);
        throw Error("Your cloud backup changed. Check it again before replacing it.");
      }
      await writeCloudBackup(user.id, prefs, old?.revision ?? null);
      setConfirm(null);
      setPending(null);
      setHasBackup(true);
      setMessage("Your private cloud backup is saved.");
    });
  }
  const [pending, setPending] = useState<{ revision: number; updated_at: string } | null>(null);
  async function restore() {
    if (!user) return;
    await run(async () => {
      const data = await readCloudBackup(user.id);
      setHasBackup(!!data);
      if (!data) {
        setConfirm(null);
        setMessage("No cloud backup yet. Save one from your device first.");
        return;
      }
      if (confirm !== "restore") {
        setPending({ revision: data.revision, updated_at: data.updated_at });
        setConfirm("restore");
        return;
      }
      if (!pending || data.revision !== pending.revision) {
        setConfirm(null);
        setPending(null);
        throw Error("Your cloud backup changed. Check it again before restoring.");
      }
      replacePrefs(data.prefs);
      setConfirm(null);
      setPending(null);
      setMessage("Your cloud backup has been restored on this device.");
    });
  }
  function importGuest() {
    try {
      const raw = localStorage.getItem(GUEST_STORAGE_KEY);
      if (!raw) {
        setMessage("No guest progress is saved on this device.");
        return;
      }
      if (confirm !== "import") {
        setConfirm("import");
        return;
      }
      const parsed = PreferencesSchema.parse(JSON.parse(raw));
      replacePrefs(decodeBackup({ version: 1, prefs: parsed }));
      setMessage("Guest progress copied to this account. Your original guest data remains.");
      setConfirm(null);
    } catch {
      setConfirm(null);
      setMessage("This device's guest data couldn't be imported safely.");
    }
  }
  async function signOut() {
    await run(async () => {
      const client = getSupabase();
      if (!client) return;
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) throw Error("Couldn't sign out. Try again.");
    });
  }
  if (!configured)
    return (
      <p className="text-sm text-muted-foreground">
        You're using Lumora on this device. Cloud accounts are not configured on this deployment
        yet.
      </p>
    );
  if (!user)
    return (
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">
          {unavailable
            ? "Cloud sign-in is temporarily unavailable. You can continue as a guest."
            : "Create a private account to back up your Blooms, preferences and garden. Guest mode works without an account."}
        </p>
        <form className="space-y-2" onSubmit={authenticate}>
          <input
            className={input}
            type="email"
            aria-label="Email"
            placeholder="Email address"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            maxLength={254}
          />
          <input
            className={input}
            type="password"
            aria-label="Password"
            placeholder="Password (at least 8 characters for new accounts)"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={mode === "signup" ? 8 : undefined}
            maxLength={128}
            required
          />
          <button
            disabled={busy}
            type="submit"
            className={button + " grad-primary text-primary-foreground"}
          >
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
          </button>
        </form>
        <button
          className="text-xs text-primary underline"
          disabled={busy}
          onClick={() => {
            setMode(mode === "signin" ? "signup" : "signin");
            setMessage("");
          }}
        >
          {mode === "signin" ? "Create a new account" : "Already have an account? Sign in"}
        </button>
        {message && (
          <p role="status" className="text-xs text-muted-foreground">
            {message}
          </p>
        )}
      </div>
    );
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium break-all">{user.email ?? "Signed in"}</p>
      <p className="text-xs text-muted-foreground">
        Back up this account’s device data, or restore it on another device. No automatic
        overwrites. Guest history remains separate.
      </p>
      {confirm ? (
        <div className="glass rounded-2xl p-3 space-y-2">
          <p className="text-sm">
            {confirm === "backup"
              ? "Replace your existing cloud backup?"
              : confirm === "restore"
                ? "Replace this account's local progress with your cloud backup?"
                : "Copy guest progress over this account's local data?"}
          </p>
          {pending && (
            <p className="text-xs text-muted-foreground">
              Cloud version: {new Date(pending.updated_at).toLocaleString()}
            </p>
          )}
          <button
            type="button"
            className={button + " grad-primary text-primary-foreground"}
            disabled={busy}
            onClick={() =>
              confirm === "backup"
                ? void backup()
                : confirm === "restore"
                  ? void restore()
                  : importGuest()
            }
          >
            Confirm {confirm}
          </button>
          <button
            type="button"
            className={button + " glass"}
            disabled={busy}
            onClick={() => {
              setConfirm(null);
              setPending(null);
            }}
          >
            Cancel
          </button>
        </div>
      ) : (
        <>
          <button
            type="button"
            disabled={busy || !hydrated}
            className={button + " grad-primary text-primary-foreground"}
            onClick={() => void backup()}
          >
            Back up to cloud
          </button>
          <button
            type="button"
            disabled={busy || !hydrated}
            className={button + " glass"}
            onClick={() => void restore()}
          >
            Restore from cloud
          </button>
          <button
            type="button"
            disabled={busy || !hydrated}
            className={button + " glass"}
            onClick={importGuest}
          >
            Import guest progress
          </button>
        </>
      )}
      {hasBackup === false && <p className="text-xs">No cloud backup found yet.</p>}
      {message && (
        <p role="status" className="text-xs text-muted-foreground">
          {message}
        </p>
      )}
      <button
        type="button"
        className="text-xs text-primary underline mt-2"
        disabled={busy}
        onClick={() => void signOut()}
      >
        Sign out
      </button>
    </div>
  );
}
