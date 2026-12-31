import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { feedReady, normalizeFeedRegion } from "../src/lib/feed-request.ts";
import { regionSearchTerms } from "../src/lib/lumi-intelligence.ts";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("feed waits for hydrated and settled regional settings", () => {
  assert.equal(feedReady(false, true, true, "2026-12-31", "", ""), false);
  assert.equal(feedReady(true, true, true, "2026-12-31", null, "Bengaluru"), false);
  assert.equal(feedReady(true, true, true, "2026-12-31", "", "Bengaluru"), false);
  assert.equal(feedReady(true, true, true, "2026-12-31", "Bengaluru", "Bengaluru"), true);
  assert.equal(feedReady(true, true, true, "2026-12-31", "", ""), true);
  assert.equal(feedReady(true, true, false, "2026-12-31", "", ""), false);
  assert.equal(feedReady(true, false, true, "2026-12-31", "", ""), false);
  assert.equal(feedReady(true, true, true, "", "", ""), false);
});
test("query scope normalizes regional input and global ignores saved label", () => {
  assert.equal(normalizeFeedRegion("global", "Bengaluru"), "");
  assert.equal(normalizeFeedRegion("manual", "  Bengaluru!  "), "Bengaluru");
  assert.equal(normalizeFeedRegion("auto", "తెలంగాణ"), "తెలంగాణ");
  assert.deepEqual(regionSearchTerms("హైదరాబాద్, తెలంగాణ"), ["హైదరాబాద్", "తెలంగాణ"]);
  assert.equal(normalizeFeedRegion("manual", "a".repeat(100)).length, 80);
});
test("app uses separate scrolling content and in-flow navigation", () => {
  assert.match(
    read("src/routes/_app.tsx"),
    /id="app-scroll"\s+data-scroll-restoration-id="app-scroll"/,
  );
  assert.match(read("src/router.tsx"), /scrollToTopSelectors: \["#app-scroll"\]/);
  assert.match(read("src/components/BottomNav.tsx"), /app-nav shrink-0/);
  assert.match(read("src/styles.css"), /\.app-shell\s*\{\s*height: 100dvh;/);
  assert.doesNotMatch(read("src/components/BottomNav.tsx"), /fixed bottom-0/);
});
test("Android app mode recognized without expanding provider access", () => {
  assert.match(read("src/components/InstallLumora.tsx"), /LumoraAndroidPilot/);
  assert.doesNotMatch(read("src/lib/api/pilot.server.ts"), /LumoraAndroidPilot/);
});
