import test from "node:test";
import assert from "node:assert/strict";
import { pilotAllowlist, verifiedPilotIdentity } from "../src/lib/pilot-access.ts";

const id = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const user = {
  id,
  email: "fixture@example.invalid",
  email_confirmed_at: "2026-12-30T00:00:00Z",
  is_anonymous: false,
};
test("private pilot rejects absent, unverified, anonymous and unlisted identities", () => {
  assert.equal(verifiedPilotIdentity(null, id), false);
  assert.equal(verifiedPilotIdentity(user, undefined), false);
  assert.equal(verifiedPilotIdentity(user, other), false);
  assert.equal(verifiedPilotIdentity({ ...user, email_confirmed_at: null }, id), false);
  assert.equal(verifiedPilotIdentity({ ...user, is_anonymous: true }, id), false);
  assert.equal(verifiedPilotIdentity(user, id), true);
});
test("malformed allowlists fail closed, duplicates are deduplicated", () => {
  assert.deepEqual(pilotAllowlist(id + ",typo"), []);
  assert.deepEqual(pilotAllowlist(id + "," + id + "," + other), [id, other]);
});
