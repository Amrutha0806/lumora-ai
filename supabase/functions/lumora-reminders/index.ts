import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import webpush from "npm:web-push@3.6.7";
import { timingSafeEqual } from "node:crypto";
import {
  UUID,
  parseAllowlist,
  parseRegistration,
  validEndpoint,
  validKey,
  validOrigin,
  reminderPayload,
} from "./policy.ts";

const env = (key: string) => Deno.env.get(key) ?? "";
const origin = env("LUMORA_PUSH_ORIGIN");
const users = parseAllowlist(env("LUMORA_PUSH_ALLOWED_USERS"));
const publicKey = env("LUMORA_VAPID_PUBLIC_KEY");
const privateKey = env("LUMORA_VAPID_PRIVATE_KEY");
const subject = env("LUMORA_VAPID_SUBJECT");
const cronSecret = env("LUMORA_PUSH_CRON_SECRET");
const url = env("SUPABASE_URL");
const serviceKey = env("SUPABASE_SERVICE_ROLE_KEY");
const enabled =
  env("LUMORA_PUSH_ENABLED") === "1" &&
  validOrigin(origin) &&
  users.length > 0 &&
  validKey(publicKey, 65) &&
  validKey(privateKey, 32) &&
  /^(mailto:[^\s@]+@[^\s@]+|https:\/\/[^\s]+)$/.test(subject) &&
  /^[A-Za-z0-9_-]{43,128}$/.test(cronSecret) &&
  Boolean(url && serviceKey);
function equalSecret(value: string) {
  const a = new TextEncoder().encode(value);
  const b = new TextEncoder().encode(cronSecret);
  return a.length === b.length && timingSafeEqual(a, b);
}
function reply(status: number, value: object, cors = false) {
  const headers: Record<string, string> = {
    "Cache-Control": "no-store",
    "Content-Type": "application/json",
  };
  if (cors)
    Object.assign(headers, {
      "Access-Control-Allow-Origin": origin,
      Vary: "Origin",
      "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
    });
  return new Response(JSON.stringify(value), { status, headers });
}
Deno.serve(async (req) => {
  const browser = req.headers.get("origin") === origin && validOrigin(origin);
  if (req.method === "OPTIONS") return reply(browser ? 200 : 403, {}, browser);
  if (!enabled)
    return reply(503, { ok: false, error: "Background reminders are not configured." }, browser);
  if (req.method !== "POST") return reply(405, { ok: false }, browser);
  if (!browser && req.headers.has("origin")) return reply(403, { ok: false });
  try {
    const db = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    // Cron is a separate secret-only entry; no browser can trigger a send.
    if (!req.headers.has("origin") && equalSecret(req.headers.get("x-lumora-cron-secret") ?? "")) {
      const { data, error } = await db.rpc("lumora_reserve_push", {
        p_origin: origin,
        p_users: users,
      });
      if (error || !Array.isArray(data)) return reply(503, { ok: false });
      let sent = 0;
      for (const d of data.slice(0, 8)) {
        if (
          !users.includes(d.user_id) ||
          !UUID.test(d.id) ||
          !validEndpoint(d.endpoint) ||
          !validKey(d.p256dh, 65) ||
          !validKey(d.auth, 16)
        )
          continue;
        // Skip revoked, replaced or updated subscriptions (race after reservation).
        const { data: current, error: lookupError } = await db
          .from("lumora_push_devices")
          .select("id")
          .eq("id", d.id)
          .eq("user_id", d.user_id)
          .eq("origin", origin)
          .eq("updated_at", d.updated_at)
          .eq("last_reserved_at", d.last_reserved_at)
          .gt("expires_at", new Date().toISOString())
          .maybeSingle();
        if (lookupError || !current) continue;
        try {
          await webpush.sendNotification(
            { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
            reminderPayload(d.id),
            {
              vapidDetails: { subject, publicKey, privateKey },
              TTL: 900,
              urgency: "normal",
              timeout: 8000,
            },
          );
          sent++;
        } catch (e) {
          const status = (e as { statusCode?: number }).statusCode;
          if (status === 404 || status === 410)
            await db
              .from("lumora_push_devices")
              .delete()
              .eq("id", d.id)
              .eq("user_id", d.user_id)
              .eq("updated_at", d.updated_at);
          // No retries and no error body/endpoint/keys in logs.
        }
      }
      return reply(200, { ok: true, reserved: data.length, sent });
    }
    if (!browser) return reply(403, { ok: false });
    const bearer = req.headers.get("authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if (!bearer) return reply(401, { ok: false }, true);
    const { data: identity, error: authError } = await db.auth.getUser(bearer);
    const user = identity?.user;
    if (
      authError ||
      !user ||
      user.is_anonymous ||
      !user.email_confirmed_at ||
      !users.includes(user.id.toLowerCase())
    )
      return reply(403, { ok: false }, true);
    const bytes = await req.arrayBuffer();
    if (bytes.byteLength > 8192) return reply(413, { ok: false }, true);
    const body = JSON.parse(new TextDecoder().decode(bytes));
    if (body.action === "register") {
      if (body.owner !== user.id) return reply(403, { ok: false }, true);
      const r = parseRegistration(body);
      if (!r) return reply(400, { ok: false }, true);
      const { data, error } = await db.rpc("lumora_register_push", {
        p_user: user.id,
        p_device: r.device,
        p_origin: origin,
        p_endpoint: r.endpoint,
        p_p256dh: r.p256dh,
        p_auth: r.auth,
        p_zone: r.zone,
        p_time: r.time,
        p_suppress: r.suppress,
      });
      if (error || data !== true)
        return reply(
          409,
          {
            ok: false,
            error: "Unable to register this device. Check your settings or device limit.",
          },
          true,
        );
      return reply(200, { ok: true }, true);
    }
    if (body.action === "revoke" && typeof body.device === "string" && UUID.test(body.device)) {
      const { error } = await db
        .from("lumora_push_devices")
        .delete()
        .eq("id", body.device)
        .eq("user_id", user.id)
        .eq("origin", origin);
      return reply(error ? 503 : 200, { ok: !error }, true);
    }
    return reply(400, { ok: false }, true);
  } catch {
    return reply(503, { ok: false, error: "Reminder service unavailable." }, browser);
  }
});
