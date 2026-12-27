import { getSupabase } from "./supabase-client";
import { BackupSchema, decodeBackup, prepareBackup } from "./account-backup";
import type { Prefs } from "./lumora-store";

export type BackupInfo = { revision: number; updated_at: string };
async function verifiedAccount(expectedId: string) {
  const client = getSupabase();
  if (!client) throw Error("Cloud accounts are not configured.");
  const { data, error } = await client.auth.getUser();
  if (error || !data.user || data.user.id !== expectedId)
    throw Error("Sign in again before syncing.");
  return { client, id: data.user.id };
}
export async function readCloudBackup(expectedId: string) {
  const { client, id } = await verifiedAccount(expectedId);
  const { data, error } = await client
    .from("lumora_profiles")
    .select("preferences,revision,updated_at")
    .eq("user_id", id)
    .maybeSingle();
  if (error) throw Error("Couldn't reach your backup. Try again later.");
  if (!data) return null;
  const prefs = decodeBackup({ version: 1, prefs: data.preferences });
  return { prefs, revision: Number(data.revision), updated_at: String(data.updated_at) };
}
export async function writeCloudBackup(expectedId: string, prefs: Prefs, revision: number | null) {
  const { client, id } = await verifiedAccount(expectedId);
  const { prefs: preferences } = BackupSchema.parse(prepareBackup(prefs));
  const result =
    revision === null
      ? await client
          .from("lumora_profiles")
          .insert({ user_id: id, preferences })
          .select("revision,updated_at")
          .single()
      : await client
          .from("lumora_profiles")
          .update({ preferences })
          .eq("user_id", id)
          .eq("revision", revision)
          .select("revision,updated_at")
          .maybeSingle();
  if (result.error || !result.data)
    throw Error(
      "Backup could not be saved. It may have changed on another device; check the cloud version and try again.",
    );
  return { revision: Number(result.data.revision), updated_at: String(result.data.updated_at) };
}
