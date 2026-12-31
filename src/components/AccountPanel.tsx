import { useState, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { useAccount } from "@/lib/account-auth";
import { useLumora } from "@/lib/lumora-store";
import { getSupabase } from "@/lib/supabase-client";
import { closeReminderNotifications } from "@/lib/reminder-device";
import { revokeBackground } from "@/lib/push-client";
import { decodeBackup, GUEST_STORAGE_KEY, PreferencesSchema } from "@/lib/account-backup";
import { readCloudBackup, writeCloudBackup } from "@/lib/cloud-backup";

const button =
  "w-full rounded-2xl px-4 py-2.5 text-sm font-medium transition active:scale-[0.99] disabled:opacity-50";

export function AccountPanel() {
  const { configured, user } = useAccount();
  const { prefs, hydrated, replacePrefs } = useLumora();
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
      await revokeBackground(user?.id).catch(() => {});
      const { error } = await client.auth.signOut({ scope: "local" });
      if (error) throw Error("Couldn't sign out. Try again.");
      await closeReminderNotifications();
      window.location.replace("/login");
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
      <Link to="/login" className="text-sm text-primary underline">
        Sign in to your account
      </Link>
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
