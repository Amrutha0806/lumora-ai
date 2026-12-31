import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  claimDaily,
  claimTest,
  localClock,
  parseReminderState,
  reminderKey,
  reminderTime,
} from "../src/lib/reminder-policy.ts";
import {
  mutateReminder,
  readReminder,
  showReminderNotification,
  closeReminderNotifications,
} from "../src/lib/reminder-device.ts";
const india = "Asia/Kolkata";
const at = (iso) => new Date(iso);
const morning = at("2026-12-30T02:00:00Z");
const enabled = { mode: "in-app" };
test("preset and valid custom times match onboarding; invalid custom times use safe default", () => {
  assert.deepEqual(
    ["morning", "afternoon", "night", "custom"].map((p) => reminderTime(p, "09:45")),
    ["07:30", "13:00", "20:30", "09:45"],
  );
  assert.equal(reminderTime("custom", "99:99"), "08:00");
  assert.equal(reminderTime("custom", ""), "08:00");
});
test("reminders use local time and stay off without explicit opt-in", () => {
  assert.deepEqual(localClock(morning, india), { day: "2026-12-30", minute: 450 });
  assert.equal(claimDaily({ mode: "off" }, "07:30", morning, true, false, india), null);
  assert.equal(claimDaily(enabled, "07:30", at("2026-12-30T01:59:00Z"), true, false, india), null);
  assert.ok(claimDaily(enabled, "07:30", morning, true, false, india));
});
test("late reminders, completed days and hidden in-app tabs do not claim", () => {
  assert.equal(claimDaily(enabled, "07:30", at("2026-12-30T02:30:00Z"), true, false, india), null);
  assert.equal(claimDaily(enabled, "07:30", morning, true, true, india), null);
  assert.equal(claimDaily(enabled, "07:30", morning, false, false, india), null);
  assert.ok(claimDaily({ mode: "system" }, "07:30", morning, false, false, india));
});
test("same-day delivery survives schedule changes and toggles; next day may deliver", () => {
  const first = claimDaily(enabled, "07:30", morning, true, false, india);
  assert.ok(first);
  assert.equal(claimDaily(first, "20:30", at("2026-12-30T15:00:00Z"), true, false, india), null);
  assert.equal(
    claimDaily({ ...first, mode: "system" }, "07:30", morning, true, false, india),
    null,
  );
  assert.ok(claimDaily(first, "07:30", at("2026-12-31T02:00:00Z"), true, false, india));
});
test("travel and DST fallback cannot trigger a second daily notification", () => {
  const first = claimDaily(enabled, "07:30", morning, true, false, india);
  assert.equal(claimDaily(first, "21:30", morning, true, false, "Pacific/Honolulu"), null);
  const ny = "America/New_York";
  const repeated = claimDaily(enabled, "01:30", at("2026-11-01T05:30:00Z"), true, false, ny);
  assert.ok(repeated);
  assert.equal(claimDaily(repeated, "01:30", at("2026-11-01T06:30:00Z"), true, false, ny), null);
  assert.equal(claimDaily(enabled, "02:30", at("2026-03-08T07:00:00Z"), true, false, ny), null);
});
test("test notification cooldown and daily receipt are independent", () => {
  assert.equal(claimTest(enabled, 100), null);
  const state = claimTest({ mode: "system" }, 100);
  assert.equal(state.lastDay, undefined);
  assert.equal(claimTest(state, 29_999), null);
  assert.ok(claimTest(state, 30_100));
  assert.ok(claimDaily(state, "07:30", morning, true, false, india));
});
test("corrupt state fails off and user scopes never overlap", () => {
  assert.deepEqual(parseReminderState(null), { mode: "off" });
  assert.deepEqual(parseReminderState('{"mode":"system","lastAt":"wrong"}'), { mode: "off" });
  assert.deepEqual(parseReminderState('{"mode":"system","lastDay":"2026-12-30"}'), { mode: "off" });
  assert.notEqual(reminderKey("a"), reminderKey("b"));
  assert.notEqual(reminderKey("a"), reminderKey());
});
test("serialized storage claims prevent simultaneous tabs from both delivering", async () => {
  const old = Object.fromEntries(
    ["window", "navigator", "localStorage"].map((k) => [
      k,
      Object.getOwnPropertyDescriptor(globalThis, k),
    ]),
  );
  const map = new Map();
  let queue = Promise.resolve();
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { isSecureContext: true, dispatchEvent() {} },
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      locks: {
        request(_name, fn) {
          const job = queue.then(fn);
          queue = job.catch(() => {});
          return job;
        },
      },
    },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) },
  });
  try {
    const key = reminderKey("a");
    await mutateReminder(key, (s) => ({ ...s, mode: "in-app" }));
    const claim = () =>
      mutateReminder(key, (s) => claimDaily(s, "07:30", morning, true, false, india));
    const results = await Promise.all([claim(), claim(), claim()]);
    assert.equal(results.filter(Boolean).length, 1);
    assert.equal(readReminder(reminderKey("b")).mode, "off");
    await mutateReminder(key, (s) => ({ ...s, mode: "off" }));
    assert.equal(await claim(), null);
    assert.equal(readReminder(key).lastDay, "2026-12-30");
    globalThis.localStorage.setItem = () => {
      throw Error("storage denied");
    };
    await assert.rejects(
      mutateReminder(key, (s) => ({ ...s, mode: "system" })),
      /storage denied/,
    );
    assert.equal(readReminder(key).mode, "off");
  } finally {
    for (const [k, d] of Object.entries(old))
      if (d) Object.defineProperty(globalThis, k, d);
      else delete globalThis[k];
  }
});
test("service worker notification tap uses only fixed same-origin route and ignores unknown tags", async () => {
  const handlers = {};
  const calls = [];
  const sw = {
    addEventListener: (name, fn) => (handlers[name] = fn),
    location: { origin: "https://example.test" },
    clients: { matchAll: async () => [], openWindow: async (url) => calls.push(url) },
  };
  vm.runInNewContext(readFileSync("public/sw.js", "utf8"), { self: sw, URL, Promise });
  let work;
  let closed = 0;
  handlers.notificationclick({
    notification: {
      tag: "unknown",
      close() {
        closed++;
      },
      data: { url: "https://elsewhere.test" },
    },
    waitUntil(p) {
      work = p;
    },
  });
  assert.equal(work, undefined);
  handlers.notificationclick({
    notification: {
      tag: "lumora-daily-bloom",
      close() {
        closed++;
      },
      data: { url: "https://elsewhere.test" },
    },
    waitUntil(p) {
      work = p;
    },
  });
  await work;
  assert.deepEqual(calls, ["/today"]);
  assert.equal(closed, 1);
});

test("system notification respects permission, late cancellation and fixed tags; cleanup touches only Lumi notices", async () => {
  const keys = ["window", "navigator", "Notification"];
  const old = Object.fromEntries(
    keys.map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
  );
  const sent = [];
  const closed = [];
  const notices = ["lumora-reminder-test", "lumora-daily-bloom", "other"].map((tag) => ({
    tag,
    close: () => closed.push(tag),
  }));
  const registration = {
    active: { state: "activated" },
    showNotification: async (title, options) => sent.push({ title, options }),
    getNotifications: async () => notices,
  };
  const notification = { permission: "denied" };
  try {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { isSecureContext: true, Notification: notification },
    });
    Object.defineProperty(globalThis, "Notification", { configurable: true, value: notification });
    Object.defineProperty(globalThis, "navigator", {
      configurable: true,
      value: { serviceWorker: { getRegistration: async () => registration } },
    });
    await assert.rejects(showReminderNotification("test"), /Allow notifications/);
    assert.equal(sent.length, 0);
    notification.permission = "granted";
    assert.equal(await showReminderNotification("test", true, () => false), false);
    assert.equal(sent.length, 0);
    assert.equal(await showReminderNotification("test", true), true);
    assert.equal(sent[0].options.tag, "lumora-reminder-test");
    assert.equal(sent[0].options.silent, true);
    await showReminderNotification("daily");
    assert.equal(sent[1].options.tag, "lumora-daily-bloom");
    await closeReminderNotifications();
    assert.deepEqual(closed, ["lumora-reminder-test", "lumora-daily-bloom"]);
  } finally {
    for (const [k, d] of Object.entries(old))
      if (d) Object.defineProperty(globalThis, k, d);
      else delete globalThis[k];
  }
});
