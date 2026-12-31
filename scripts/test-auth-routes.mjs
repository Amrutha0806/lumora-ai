// Run against the Vite preview or a deployed Lumora test instance without credentials.
const origin = process.argv[2] ?? "http://localhost:5173";
const protectedRoutes = [
  "/",
  "/today",
  "/explore",
  "/garden",
  "/lumi",
  "/me",
  "/bloom",
  "/onboarding",
  "/reset-password",
];
let failures = 0;
for (const path of protectedRoutes) {
  const res = await fetch(new URL(path, origin), { redirect: "manual" });
  const location = res.headers.get("location");
  const passed =
    res.status >= 300 &&
    res.status < 400 &&
    location !== null &&
    new URL(location, origin).origin === new URL(origin).origin &&
    new URL(location, origin).pathname === "/login" &&
    /no-store/i.test(res.headers.get("cache-control") ?? "");
  console.log(passed ? "PASS" : "FAIL", path, res.status, location ?? "");
  if (!passed) failures++;
}
for (const path of ["/login", "/auth/callback"]) {
  const res = await fetch(new URL(path, origin), { redirect: "manual" });
  const passed = res.status === 200 && /no-store/i.test(res.headers.get("cache-control") ?? "");
  console.log(passed ? "PASS" : "FAIL", path, res.status);
  if (!passed) failures++;
}
if (failures) process.exitCode = 1;
