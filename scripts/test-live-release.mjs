// Uses only anonymous, read-only requests to a deployed HTTPS origin.
import assert from "node:assert/strict";
const url = new URL(process.argv[2]);
const channel = process.argv[3] ?? "demo";
assert.equal(url.protocol, "https:");
assert.equal(url.origin + "/", url.href, "Provide the deployment origin, not a subpage");
assert.ok(["demo", "beta", "pilot"].includes(channel));
const origin = url.origin;
const paths = [
  "/",
  "/today",
  "/explore",
  "/garden",
  "/lumi",
  "/me",
  "/bloom",
  "/onboarding",
  "/reset-password",
  "/login",
  "/auth/callback",
  "/about",
];
for (const path of paths) {
  const r = await fetch(new URL(path, origin), {
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
  });
  const authPage = ["/login", "/auth/callback", "/about"].includes(path);
  const protectedPage = path === "/reset-password" || (channel !== "demo" && !authPage);
  if (protectedPage) {
    assert.ok([302, 303, 307, 308].includes(r.status), path + " " + r.status);
    assert.equal(new URL(r.headers.get("location"), origin).origin, origin, path);
    assert.equal(new URL(r.headers.get("location"), origin).pathname, "/login", path);
  } else {
    assert.equal(r.status, 200, path);
    assert.match(await r.text(), /Lumora/i, path);
  }
  assert.match(r.headers.get("cache-control") ?? "", /no-store/, path);
  console.log("PASS", path, r.status);
}
const staticPaths = [
  "/manifest.webmanifest",
  "/sw.js",
  "/offline.html",
  "/icons/lumi-192.png",
  "/icons/lumi-512.png",
];
for (const path of staticPaths) {
  const r = await fetch(new URL(path, origin), {
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(r.status, 200, path);
  if (path.endsWith(".webmanifest")) {
    const m = await r.json();
    assert.equal(m.display, "standalone");
    assert.equal(m.start_url, "/");
  } else if (path.endsWith(".png")) {
    const data = Buffer.from(await r.arrayBuffer());
    assert.equal(data.subarray(1, 4).toString(), "PNG");
  } else if (path.endsWith(".js")) {
    assert.match(r.headers.get("content-type") ?? "", /javascript/, path);
    assert.match(await r.text(), /addEventListener\("push"/, path);
  } else assert.match(await r.text(), /Lumora/i, path);
  console.log("PASS", path, r.status);
}
console.log(
  "HTTP release smoke passed. Phone install, notification permission and signed-in flows still require device tests.",
);
