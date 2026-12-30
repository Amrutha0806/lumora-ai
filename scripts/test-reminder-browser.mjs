// Isolated Chromium smoke test against a credential-free demo preview.
// Run after starting the unconfigured production preview. Never use a real account.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const origin = new URL(process.argv[2] ?? "http://127.0.0.1:5177").origin;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const dir = await mkdtemp(join(tmpdir(), "lumora-reminder-browser-"));
const chrome = spawn(
  process.env.CHROMIUM_PATH || "chromium",
  [
    "--headless",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--no-first-run",
    "--remote-debugging-port=0",
    "--user-data-dir=" + dir,
    "about:blank",
  ],
  { stdio: "ignore" },
);
let ws;
const pending = new Map();
let id = 0;
async function until(fn, label, seconds = 25) {
  const end = Date.now() + seconds * 1000;
  while (Date.now() < end) {
    if (chrome.exitCode !== null || chrome.signalCode !== null)
      throw Error("Chromium exited; install a working Chromium or set CHROMIUM_PATH.");
    try {
      const value = await fn();
      if (value) return value;
    } catch {}
    await sleep(200);
  }
  throw Error("Timeout: " + label);
}
try {
  const port = await until(
    async () => (await readFile(join(dir, "DevToolsActivePort"), "utf8")).split("\n")[0],
    "Chromium DevTools",
  );
  const info = await (await fetch("http://127.0.0.1:" + port + "/json/version")).json();
  ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });
  ws.addEventListener("message", (e) => {
    const m = JSON.parse(e.data);
    if (!m.id) return;
    const p = pending.get(m.id);
    if (!p) return;
    pending.delete(m.id);
    clearTimeout(p.timer);
    if (m.error) p.reject(Error(m.error.message));
    else p.resolve(m.result);
  });
  const cmd = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const request = ++id;
      const timer = setTimeout(() => {
        pending.delete(request);
        reject(Error("CDP timeout: " + method));
      }, 15000);
      pending.set(request, { resolve, reject, timer });
      ws.send(JSON.stringify({ id: request, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  const { targetId } = await cmd("Target.createTarget", { url: origin + "/" });
  const { sessionId } = await cmd("Target.attachToTarget", { targetId, flatten: true });
  const evalJS = async (expression) => {
    const r = await cmd(
      "Runtime.evaluate",
      { expression, returnByValue: true, awaitPromise: true },
      sessionId,
    );
    if (r.exceptionDetails)
      throw Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const navigate = async (path) => {
    await cmd("Page.navigate", { url: origin + path }, sessionId);
    await until(() => evalJS("document.readyState === 'complete'"), "page ready");
  };
  const hasText = (text) =>
    evalJS("document.body?.innerText.includes(" + JSON.stringify(text) + ")");
  const button = (label) =>
    "Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()===" +
    JSON.stringify(label) +
    ")";
  const click = async (label) => {
    await until(
      () => evalJS("!!" + button(label) + " && !" + button(label) + ".disabled"),
      "button " + label,
    );
    await evalJS(button(label) + ".click()");
  };
  const prefsKey = "lumora.prefs.v1",
    reminder = "lumora.reminders.v1.guest";
  await until(
    () => evalJS("location.origin === " + JSON.stringify(origin) + " && !!document.body"),
    "demo origin",
  );
  assert.equal(
    await evalJS("location.pathname === '/login'"),
    false,
    "Only use the unconfigured demo",
  );
  await evalJS(`(() => {
    const now=new Date();now.setHours((now.getHours()+12)%24);
    const future=String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0");
    localStorage.setItem(${JSON.stringify(prefsKey)},JSON.stringify({onboarded:true,palette:"cosmic",notifyTime:"custom",customTime:future}));
    localStorage.removeItem(${JSON.stringify(reminder)});
  })()`);
  await navigate("/me");
  await until(() => hasText("Closed-app delivery isn't available yet."), "reminder panel");
  assert.equal(await evalJS(button("Off") + ".getAttribute('aria-pressed')"), "true");
  console.log("PASS: default off, explicit open-app limitation");
  await cmd("Browser.setPermission", {
    origin,
    permission: { name: "notifications" },
    setting: "granted",
  });
  await click("System notification");
  await until(() => hasText("Your reminder preference is saved"), "system opt-in");
  await click("Send test notification");
  await until(() => hasText("Test notification sent"), "system test");
  const notices = await evalJS(
    "(async()=>{const r=await navigator.serviceWorker.ready;return (await r.getNotifications()).map(n=>n.tag)})()",
  );
  assert.ok(notices.includes("lumora-reminder-test"));
  assert.equal(
    await evalJS(
      "JSON.parse(localStorage.getItem(" + JSON.stringify(reminder) + ")).lastDay ?? null",
    ),
    null,
  );
  console.log("PASS: real Chromium service-worker test notification, no daily receipt");
  await click("Off");
  await until(() => hasText("Reminders turned off"), "disable");
  assert.equal(
    await evalJS(
      "(async()=>{const r=await navigator.serviceWorker.ready;return (await r.getNotifications()).filter(n=>n.tag==='lumora-reminder-test').length})()",
    ),
    0,
  );
  console.log("PASS: disabling closes test notification");
  // Set the due time in the isolated test profile before reload. Use actual device clock.
  await evalJS(`(() => { const p=JSON.parse(localStorage.getItem(${JSON.stringify(prefsKey)}));const d=new Date();
    p.notifyTime="custom";p.customTime=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
    localStorage.setItem(${JSON.stringify(prefsKey)},JSON.stringify(p)); })()`);
  await navigate("/me");
  await until(() => hasText("Closed-app delivery isn't available yet."), "reloaded controls");
  await click("In-app");
  await until(() => hasText("A little Bloom from Lumi"), "due in-app reminder", 35);
  const receipt = await evalJS(
    "JSON.parse(localStorage.getItem(" + JSON.stringify(reminder) + ")).lastDay",
  );
  assert.match(receipt, /^\d{4}-\d{2}-\d{2}$/);
  console.log("PASS: scheduled in-app banner and durable daily receipt");
  await click("Dismiss");
  await navigate("/me");
  await until(() => hasText("Closed-app delivery isn't available yet."), "reload after dismissal");
  await sleep(16000);
  assert.equal(await hasText("A little Bloom from Lumi"), false);
  assert.equal(
    await evalJS("JSON.parse(localStorage.getItem(" + JSON.stringify(reminder) + ")).lastDay"),
    receipt,
  );
  console.log("PASS: reload does not repeat the same daily reminder");
  await click("Off");
  console.log("PASS: isolated Chromium preview checks");
} finally {
  ws?.close();
  chrome.kill();
  await sleep(500);
  await rm(dir, { recursive: true, force: true }).catch(() => {});
}
