import test from "node:test";
import assert from "node:assert/strict";
import { TODAY_BLOOMS } from "../src/lib/blooms.ts";
import { EMPTY_INTERESTS, recordRead, toggleSaved } from "../src/lib/learning-progress.ts";
import {
  profileStorageKey,
  prepareBackup,
  decodeBackup,
  BackupSchema,
} from "../src/lib/account-backup.ts";
import { readFileSync } from "node:fs";
const baseline = () => ({
  onboarded: true,
  palette: "sakura",
  purpose: "career",
  careerField: "AI Engineer",
  learningStyle: "fun",
  perspective: false,
  primaryLanguage: "English",
  comfortLanguage: "Telugu",
  location: "manual",
  locationLabel: "Hyderabad",
  notifyTime: "custom",
  customTime: "08:25",
  interests: { ...EMPTY_INTERESTS },
  savedBlooms: [],
  savedDetails: {},
  openedIds: [],
  readIds: [],
  activityDate: "2026-12-27",
  completedToday: 0,
  streak: 0,
});
test("account storage keys isolate guest and different accounts", () => {
  assert.equal(profileStorageKey(), "lumora.prefs.v1");
  assert.notEqual(profileStorageKey("one"), profileStorageKey("two"));
  assert.notEqual(profileStorageKey("one"), profileStorageKey());
});
test("account backup round-trip preserves preferences, actual saved Bloom and progress", () => {
  const progress = toggleSaved(
    recordRead(baseline(), TODAY_BLOOMS[0], "2026-12-27"),
    TODAY_BLOOMS[0],
  );
  assert.deepEqual(decodeBackup(prepareBackup(progress)), progress);
});
test("backup rejects invalid versions, corrupt scores, unsafe source links; strips extra data", () => {
  assert.equal(BackupSchema.safeParse({ version: 2, prefs: baseline() }).success, false);
  assert.equal(
    BackupSchema.safeParse({
      version: 1,
      prefs: { ...baseline(), interests: { ...EMPTY_INTERESTS, ai: -1 } },
    }).success,
    false,
  );
  const malicious = {
    ...TODAY_BLOOMS[0],
    article: {
      id: "x",
      title: "Test",
      description: "Test",
      category: "ai",
      source: "Test",
      url: "javascript:alert(1)",
      publishedAt: "2026-12-27",
    },
  };
  assert.equal(
    BackupSchema.safeParse({ version: 1, prefs: { ...baseline(), savedDetails: { x: malicious } } })
      .success,
    false,
  );
  const data = prepareBackup({ ...baseline(), password: "not part of the snapshot" });
  assert.equal(Object.hasOwn(data.prefs, "password"), false);
});
test("backup size limit prevents oversized payloads", () => {
  const b = TODAY_BLOOMS[0];
  const details = Object.fromEntries(
    Array.from({ length: 40 }, (_, i) => [
      "large-" + i,
      { ...b, id: "large-" + i, short: "x".repeat(7000), why: "y".repeat(7000) },
    ]),
  );
  assert.throws(() => prepareBackup({ ...baseline(), savedDetails: details }), /too large/);
});
test("ordered SQL enables ownership RLS, limits grants and protects revisions", () => {
  const original = readFileSync(
    new URL(
      "../supabase/migrations/20261227161358_create_lumora_profiles_with_rls.sql",
      import.meta.url,
    ),
    "utf8",
  );
  const version = readFileSync(
    new URL("../supabase/migrations/20261227162723_version_lumora_profiles.sql", import.meta.url),
    "utf8",
  );
  assert.match(original, /enable row level security/i);
  assert.match(
    original,
    /revoke all on table public\.lumora_profiles from public, anon, authenticated/i,
  );
  assert.equal((original.match(/\(select auth\.uid\(\)\) = user_id/g) || []).length, 4);
  assert.match(version, /octet_length\(preferences::text\) <= 524288/i);
  assert.match(version, /grant insert \(user_id, preferences\), update \(preferences\)/i);
  assert.match(version, /new\.revision := old\.revision \+ 1/i);
  assert.match(version, /security invoker/i);
});
