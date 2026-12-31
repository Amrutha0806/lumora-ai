import test from "node:test";
import assert from "node:assert/strict";
import { createECDH } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  validOrigin,
  validEndpoint,
  validKey,
  validZone,
  parseRegistration,
  parseAllowlist,
  reminderPayload,
} from "../supabase/functions/lumora-reminders/policy.ts";
import { claimDaily, claimTest, parseReminderState } from "../src/lib/reminder-policy.ts";

const device = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const other = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
test("push origins must be exact HTTPS origins", () => {
  assert.ok(validOrigin("https://lumora.example.com"));
  for (const x of [
    "http://lumora.example.com",
    "https://lumora.example.com/",
    "https://lumora.example.com:8080",
    "https://lumora.example.com/path",
    "https://someone@lumora.example.com",
  ])
    assert.equal(validOrigin(x), false, x);
});
test("only known HTTPS push endpoints without credentials or user-controlled query are accepted", () => {
  for (const x of [
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://fcm.googleapis.com/wp/abc",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://web.push.apple.com/abc",
  ])
    assert.ok(validEndpoint(x), x);
  for (const x of [
    "http://fcm.googleapis.com/wp/a",
    "https://fcm.googleapis.com.evil.example/wp/a",
    "https://fcm.googleapis.com@evil.example/wp/a",
    "https://fcm.googleapis.com:842/wp/a",
    "https://fcm.googleapis.com/wp/a?url=other",
    "https://fcm.googleapis.com/wp/a#x",
    "https://127.0.0.1/a",
    "https://fcm.googleapis.com/other/a",
    "https://web.push.apple.com/",
  ])
    assert.equal(validEndpoint(x), false, x);
});
test("registration validation rejects malformed keys and schedules", () => {
  const key = createECDH("prime256v1");
  key.generateKeys();
  const p256dh = key.getPublicKey().toString("base64url");
  const auth = Buffer.alloc(16, 1).toString("base64url");
  assert.ok(validKey(p256dh, 65));
  assert.ok(validKey(auth, 16));
  assert.equal(validKey("A".repeat(87), 65), false);
  assert.equal(validKey(auth + "=", 16), false);
  assert.ok(validZone("Asia/Kolkata"));
  assert.equal(validZone("not/a/timezone"), false);
  const r = {
    device,
    endpoint: "https://fcm.googleapis.com/wp/a",
    p256dh,
    auth,
    zone: "Asia/Kolkata",
    time: "07:30",
    suppress: false,
  };
  assert.deepEqual(parseRegistration(r), r);
  for (const invalid of [
    { device: "not-uuid" },
    { time: "24:00" },
    { time: "07:60" },
    { zone: "Mars/Space" },
    { auth: "bad" },
    { p256dh: "bad" },
    { suppress: 1 },
  ])
    assert.equal(parseRegistration({ ...r, ...invalid }), null);
});
test("pilot allowlist is restrictive and fixed payload contains no personal content", () => {
  assert.deepEqual(parseAllowlist(""), []);
  assert.deepEqual(parseAllowlist(device + ", invalid"), []);
  assert.deepEqual(parseAllowlist(device + "," + device + "," + other), [device, other]);
  assert.deepEqual(JSON.parse(reminderPayload(device)), {
    version: 1,
    device,
    kind: "daily-bloom",
  });
});
test("push mode never claims open-app or test notifications", () => {
  const state = parseReminderState('{"mode":"push"}');
  assert.equal(state.mode, "push");
  assert.equal(
    claimDaily(state, "07:30", new Date("2026-12-30T02:00:00Z"), true, false, "Asia/Kolkata"),
    null,
  );
  assert.equal(claimTest(state, Date.now()), null);
});
test("service worker fails closed on malformed, revoked, expired, mismatched or duplicate consent", async () => {
  const handlers = {};
  let receipt;
  const notices = [];
  const indexedDB = {
    open() {
      const request = {
        result: {
          close() {},
          transaction() {
            const tx = {
              objectStore() {
                return {
                  get() {
                    const req = { result: receipt };
                    queueMicrotask(() => {
                      req.onsuccess();
                      queueMicrotask(() => tx.oncomplete());
                    });
                    return req;
                  },
                  put(value) {
                    receipt = value;
                  },
                };
              },
            };
            return tx;
          },
        },
      };
      queueMicrotask(() => request.onsuccess());
      return request;
    },
  };
  const self = {
    addEventListener: (kind, fn) => (handlers[kind] = fn),
    registration: {
      async showNotification(title, options) {
        notices.push({ title, options });
      },
    },
  };
  vm.runInNewContext(readFileSync(new URL("../public/sw.js", import.meta.url), "utf8"), {
    self,
    indexedDB,
    Date,
    Intl,
  });
  async function push(payload) {
    let result;
    handlers.push({ data: { json: () => payload }, waitUntil: (p) => (result = p) });
    await result;
  }
  const expected = JSON.parse(reminderPayload(device));
  await push({ kind: "arbitrary", device, version: 1 });
  await push(expected); // no consent
  receipt = { device: other, zone: "Asia/Kolkata", expiresAt: Date.now() + 3600000 };
  await push(expected);
  receipt = { device, zone: "Asia/Kolkata", expiresAt: Date.now() - 1 };
  await push(expected);
  assert.equal(notices.length, 0);
  receipt = {
    device,
    owner: "not-in-message",
    zone: "Asia/Kolkata",
    expiresAt: Date.now() + 3600000,
  };
  await push(expected);
  await push(expected);
  assert.equal(notices.length, 1);
  assert.equal(notices[0].options.tag, "lumora-daily-bloom");
  assert.equal(notices[0].options.silent, true);
  assert.ok(!JSON.stringify(notices).includes(receipt.owner));
  assert.ok(receipt.lastAt);
  receipt = undefined;
  await push(expected);
  assert.equal(notices.length, 1);
});
