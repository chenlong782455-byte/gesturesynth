const TIERS = {
  studio: { cents: 900, name: "Studio", interval: "month" },
  "studio-annual": { cents: 9000, name: "Studio Annual", interval: "year" },
};
const LIMITS = {
  free: { take_seconds: 120, lossless: false, midi: false },
  studio: { take_seconds: 300, lossless: true, midi: true },
  "studio-annual": { take_seconds: 300, lossless: true, midi: true },
};
const COOKIE = "shipsite_session";
const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  const extra = {};
  for (const [key, value] of Object.entries(headers)) extra[key] = Array.isArray(value) ? value.join(", ") : value;
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extra },
  });
}
function wantsHtml(request) {
  if (request.headers.get("sec-fetch-mode") === "navigate") return true;
  return (request.headers.get("accept") || "").includes("text/html");
}
function redirect(location, cookies = []) {
  return new Response(null, { status: 302, headers: { location, "cache-control": "no-store", "set-cookie": cookies } });
}
function cookies(request) {
  return Object.fromEntries(
    (request.headers.get("cookie") || "")
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf("=");
        return index < 0 ? [part, ""] : [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
      }),
  );
}
function token(bytes = 16) {
  const data = crypto.getRandomValues(new Uint8Array(bytes));
  return [...data].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function safePath(value, fallback = "/account/") {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}
function cookie(name, value, maxAge, secure) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}
function b64(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
function b64url(bytes) {
  let binary = "";
  new Uint8Array(bytes).forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
async function sha256(value) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", typeof value === "string" ? encoder.encode(value) : value))]
    .map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function googleReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}
function paymentReady(env) {
  return Boolean((env.PAYMENT_TEST_MERCHANT_ID || env.PAYMENT_MERCHANT_ID) && (env.PAYMENT_TEST_PRIVATE_KEY || env.PAYMENT_PRIVATE_KEY));
}
function liveMode(env) {
  return env.SHIPSITE_ENVIRONMENT === "production" && Boolean(env.PAYMENT_MERCHANT_ID && env.PAYMENT_PRIVATE_KEY);
}
function originOf(request) {
  return new URL(request.url).origin;
}
function signInStart(request, next) {
  return `${originOf(request)}/api/auth/google/start?next=${encodeURIComponent(next)}`;
}
async function requireAccount(request, env, next) {
  const account = await session(request, env);
  if (account) return { account };
  if (wantsHtml(request)) return { response: redirect(signInStart(request, next)) };
  return { response: json({ error: "sign_in_required" }, 401) };
}

async function session(request, env) {
  if (!env.DB) return null;
  const value = cookies(request)[COOKIE];
  if (!value) return null;
  const row = await env.DB.prepare(
    "SELECT user_email, user_sub, expires_at FROM shipsite_sessions WHERE token_hash=? AND expires_at>?",
  ).bind(await sha256(value), new Date().toISOString()).first().catch(() => null);
  return row ? { email: String(row.user_email).toLowerCase(), sub: row.user_sub, token: value } : null;
}
async function accountFor(env, email) {
  return env.DB.prepare("SELECT * FROM accounts WHERE email=?").bind(email).first();
}
async function currentOrder(env, email) {
  const now = Math.floor(Date.now() / 1000);
  return env.DB.prepare(
    "SELECT * FROM orders WHERE user_email=? AND state='active' AND (expires_at IS NULL OR expires_at>?) ORDER BY updated_at DESC LIMIT 1",
  ).bind(email, now).first().catch(() => null);
}
function planView(order, env) {
  const paid = Boolean(order && TIERS[order.tier] && paymentReady(env));
  const id = paid ? order.tier : "free";
  const limits = LIMITS[id];
  return {
    paid,
    plan: paid ? order.tier : null,
    limits,
    used: {},
    tier: paid ? order.tier : "free",
    status: paid ? (order.cancel_at_period_end ? "ending" : "active") : "free",
    name: paid ? TIERS[order.tier].name : "Free",
    expires_at: order?.expires_at || null,
    valid_until: order?.expires_at ? new Date(Number(order.expires_at) * 1000).toISOString() : null,
    cancel_at_period_end: Boolean(order?.cancel_at_period_end),
    recording_seconds_per_take: limits.take_seconds,
    formats: paid ? ["compressed", "wav", "midi"] : ["compressed"],
    wav_sample_rate_hz: paid ? 48000 : null,
    wav_bit_depth: paid ? 16 : null,
    payment_connected: paymentReady(env),
  };
}
function plansCatalog() {
  return Object.fromEntries(["free", "studio", "studio-annual"].map((id) => [id, { limits: LIMITS[id] }]));
}
async function ensureContactTable(db) {
  const cols = await db.prepare("PRAGMA table_info(shipsite_contact_messages)").all();
  const names = new Set((cols.results || []).map((row) => String(row.name)));
  if (names.has("payload") && names.has("path")) return;
  if (names.size) {
    await db.prepare("DROP TABLE IF EXISTS shipsite_contact_messages_legacy").run();
    await db.prepare("ALTER TABLE shipsite_contact_messages RENAME TO shipsite_contact_messages_legacy").run();
  }
  await db.prepare("CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, path TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL)").run();
}

async function ensureEventsTable(db) {
  await db.prepare("CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT NOT NULL, props TEXT NOT NULL, environment TEXT, created_at TEXT NOT NULL)").run();
  const cols = await db.prepare("PRAGMA table_info(shipsite_events)").all();
  const names = new Set((cols.results || []).map((row) => String(row.name)));
  if (!names.has("environment")) await db.prepare("ALTER TABLE shipsite_events ADD COLUMN environment TEXT").run();
}

async function recordEvent(env, name, path, props) {
  if (!env.DB) return;
  const stamped = { ...(props || {}), environment: String(env.SHIPSITE_ENVIRONMENT || "production") };
  const run = async () => {
    await ensureEventsTable(env.DB);
    await env.DB.prepare("INSERT INTO shipsite_events (id,name,path,props,environment,created_at) VALUES (?,?,?,?,?,?)")
      .bind(`evs_${token(8)}`, name, path, JSON.stringify(stamped), stamped.environment, new Date().toISOString()).run();
  };
  await run().catch(() => {});
}

async function waffo(env, path, body) {
  const merchantId = liveMode(env) ? env.PAYMENT_MERCHANT_ID : (env.PAYMENT_TEST_MERCHANT_ID || env.PAYMENT_MERCHANT_ID);
  const pem = liveMode(env) ? env.PAYMENT_PRIVATE_KEY : (env.PAYMENT_TEST_PRIVATE_KEY || env.PAYMENT_PRIVATE_KEY);
  if (!merchantId || !pem) throw Object.assign(new Error("api_key_missing"), { status: 503 });
  const nonce = token(16);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const payload = JSON.stringify(body);
  const signing = `body-sha256=${b64url(await crypto.subtle.digest("SHA-256", encoder.encode(payload)))}\nmerchant-id=${merchantId}\nnonce=${nonce}\ntimestamp=${timestamp}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    b64(pem.replace(/\\n/g, "\n").replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s+/g, "")),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = b64url(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, encoder.encode(signing)));
  const response = await fetch(`${liveMode(env) ? "https://api.waffo.com" : "https://api-sandbox.waffo.com"}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "merchant-id": merchantId, timestamp, nonce, signature },
    body: payload,
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.error?.message || result?.message || "payment_provider_error");
  return result?.data || result;
}

const WAFFO_PUBLIC_KEY = "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqNk2K2yKsg5PYWCDghH5AT+Q8G2pr74fJ6zzxebTdVR4uGYmOBCNkkwh9Kkbndz/r63AFPh4jzdIL4cxWcdTmravcUPndOsAXwOsTWUXEIf8hMaRbT0hzASXvIM2PhUks3Pgf6RdtBOQSXJtaOk/0x/tq9DWYqbC/PdZ/z0OXFurWrNj3kYzuVzexqHpz7gRfUwf5S9mDYaepkFehuw4V2SLnM8JKYGeqd6Tsd5B3y7iZXpQ/b3wfrjTu4Qs8tG6vjEu2qbTc6bKCVPydJtggvPhYcbwE0J5wmd6cCbrV1d85p1nHQ0lY8R93xXJmrBf0ND9frNmV2KakF/RKXycgI6fjJB0tXQIDAQAB";
async function verifyWebhook(raw, request) {
  const header = request.headers.get("x-waffo-signature") || "";
  const timestamp = header.match(/t=([^,]+)/)?.[1];
  const signature = header.match(/v1=([^,]+)/)?.[1];
  if (!timestamp || !signature) return null;
  const key = await crypto.subtle.importKey("spki", b64(WAFFO_PUBLIC_KEY), { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64(signature), encoder.encode(`${timestamp}.${raw}`)).catch(() => false);
  if (!valid) return null;
  const event = JSON.parse(raw);
  return event?.id && event?.type ? event : null;
}

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const { pathname: path, searchParams } = url;
  const method = request.method;
  if (method === "OPTIONS") return new Response(null, { status: 204, headers: { allow: "GET, POST, OPTIONS" } });
  if (!env.DB && path !== "/api/auth/config" && path !== "/api/_site/integrations/payments" && path !== "/api/auth/google/start") return json({ error: "database_unavailable" }, 503);

  if (path === "/api/auth/config" && method === "GET") return json({ sign_in_ready: false });
  if (path === "/api/_site/integrations/payments" && method === "GET") return json({ configured: paymentReady(env), provider: "waffo", mode: liveMode(env) ? "live" : "test" });
  if (path === "/api/_site/integrations/auth" && method === "GET") return json({ provider: "google", configured: googleReady(env), client_id: env.GOOGLE_CLIENT_ID || null });

  if ((path === "/api/_site/contact" || path === "/api/contact") && method === "POST") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
    if (body.company) return json({ ok: true, stored: true });
    const email = String(body.email || "").trim();
    const message = String(body.message || "").trim();
    const name = String(body.name || "").trim();
    if (((path !== "/api/contact" || email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || message.length < 2 || message.length > 5000) return json({ error: "Enter a valid email and a message." }, 400);
    const visitor = request.headers.get("x-shipsite-qa-visit") || request.headers.get("cf-connecting-ip") || "local";
    const windowId = `${await sha256(visitor)}:${Math.floor(Date.now() / 600000)}`;
    try {
      const current = await env.DB.prepare("SELECT count FROM rate_windows WHERE id=?").bind(windowId).first();
      if (Number(current?.count || 0) >= 5) return json({ error: "rate_limited" }, 429);
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("INSERT INTO rate_windows (id,subject,window_start,count,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET count=count+1,updated_at=excluded.updated_at")
        .bind(windowId, "contact", now, 1, now).run();
    } catch (err) {
      if (!/no such table/i.test(String(err))) throw err;
    }
    const stored = JSON.stringify({ name, email, message, path: String(body.path || "/contact/") });
    const nowIso = new Date().toISOString();
    try {
      await ensureContactTable(env.DB);
      await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?,?,?,?)")
        .bind(`msg_${token(12)}`, String(body.path || "/contact/"), stored, nowIso).run();
    } catch (err) {
      return json({ error: "contact_store_failed", detail: String(err && err.message ? err.message : err).slice(0, 300) }, 500);
    }
    return json({ ok: true, stored: true, message: "Your message was stored. We will reply to your email." });
  }

  if (path === "/api/_site/events" && method === "POST") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "invalid_json" }, 400); }
    const name = String(body.name || "");
    if (["purchase", "refund", "checkout_started", "checkout_completed"].includes(name)) return json({ error: "reserved_event" }, 400);
    if (!/^[a-z0-9_]{1,64}$/.test(name)) return json({ error: "invalid_event" }, 400);
    const environment = String(env.SHIPSITE_ENVIRONMENT || body.environment || "production");
    const props = body.props && typeof body.props === "object" ? body.props : {};
    props.environment = environment;
    try {
      await ensureEventsTable(env.DB);
      await env.DB.prepare("INSERT INTO shipsite_events (id,name,path,props,environment,created_at) VALUES (?,?,?,?,?,?)")
        .bind(`evs_${token(8)}`, name, String(body.path || url.pathname), JSON.stringify(props), environment, new Date().toISOString()).run();
    } catch (err) {
      return json({ error: "event_store_failed", detail: String(err && err.message ? err.message : err).slice(0, 300) }, 500);
    }
    return json({ ok: true });
  }

  if (path === "/api/auth/google/start" && method === "GET") {
    const next = safePath(searchParams.get("next") || searchParams.get("return_to"));
    if (!googleReady(env)) {
      return wantsHtml(request) ? redirect(`${originOf(request)}/?sign_in=google_auth_not_configured`) : json({ error: "google_auth_not_configured" }, 409);
    }
    const state = token(16);
    const nonce = token(16);
    const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    auth.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
    auth.searchParams.set("redirect_uri", `${originOf(request)}/api/auth/google/callback`);
    auth.searchParams.set("response_type", "code");
    auth.searchParams.set("scope", "openid email profile");
    auth.searchParams.set("state", state);
    auth.searchParams.set("nonce", nonce);
    auth.searchParams.set("prompt", "select_account");
    return redirect(auth.toString(), [cookie("gs_oauth", JSON.stringify({ state, nonce, next }), 600, url.protocol === "https:")]);
  }

  if (path === "/api/auth/google/callback" && method === "GET") {
    let oauth;
    try { oauth = JSON.parse(cookies(request).gs_oauth || ""); } catch { return json({ error: "oauth_state_missing" }, 400); }
    if (!oauth.state || searchParams.get("state") !== oauth.state || !searchParams.get("code")) return json({ error: "oauth_state_invalid" }, 400);
    const exchanged = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ code: searchParams.get("code"), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: `${originOf(request)}/api/auth/google/callback`, grant_type: "authorization_code" }),
    });
    const tokens = await exchanged.json();
    if (!exchanged.ok || !tokens.id_token) return json({ error: "google_token_failed" }, 502);
    const claims = JSON.parse(new TextDecoder().decode(b64(tokens.id_token.split(".")[1])));
    if (claims.nonce !== oauth.nonce || claims.aud !== env.GOOGLE_CLIENT_ID || !claims.email || !claims.sub) return json({ error: "invalid_google_identity" }, 401);
    const email = String(claims.email).toLowerCase();
    const now = Math.floor(Date.now() / 1000);
    let account = await accountFor(env, email);
    if (!account) {
      const id = token(16);
      await env.DB.prepare("INSERT INTO accounts (id,email,google_sub,created_at,updated_at) VALUES (?,?,?,?,?)").bind(id, email, claims.sub, now, now).run();
      account = { id };
    } else {
      await env.DB.prepare("UPDATE accounts SET google_sub=?,updated_at=? WHERE email=?").bind(claims.sub, now, email).run();
    }
    const value = token(32);
    const expires = new Date(Date.now() + 30 * 86400000).toISOString();
    await env.DB.prepare("INSERT INTO shipsite_sessions (id,token_hash,user_sub,user_email,expires_at) VALUES (?,?,?,?,?)")
      .bind(token(16), await sha256(value), claims.sub, email, expires).run();
    return redirect(safePath(oauth.next), [cookie(COOKIE, value, 30 * 86400, url.protocol === "https:"), cookie("gs_oauth", "", 0, url.protocol === "https:")]);
  }

  if (path === "/api/auth/logout" && method === "POST") {
    const value = cookies(request)[COOKIE];
    if (value) await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token_hash=?").bind(await sha256(value)).run().catch(() => {});
    return json({ ok: true }, 200, { "set-cookie": cookie(COOKIE, "", 0, url.protocol === "https:") });
  }

  if (path === "/api/auth/me" && method === "GET") {
    const account = await session(request, env);
    const order = account ? await currentOrder(env, account.email) : null;
    return json(account ? { signed_in: true, user: { email: account.email }, ...planView(order, env) } : { signed_in: false, user: null, ...planView(null, env) });
  }

  if (path === "/api/pay/plan" && method === "GET") {
    if (searchParams.get("session_id")) {
      const order = await env.DB.prepare("SELECT tier,state FROM orders WHERE provider_order_id=?").bind(searchParams.get("session_id")).first();
      const status = !order ? "pending" : order.state === "refunded" ? "refunded" : order.state === "cancelled" ? "canceled" : order.state === "active" ? "active" : "pending";
      return json({ status, plan: order?.tier || null, paid: status === "active" });
    }
    const account = await session(request, env);
    const order = account ? await currentOrder(env, account.email) : null;
    return json({ ...planView(order, env), offers: [], plans: plansCatalog() });
  }

  if (path === "/api/export/authorize" && method === "POST") {
    if (!paymentReady(env)) return json({ error: "waffo_not_connected", message: "Waffo checkout is not connected yet." }, 503);
    if (!googleReady(env)) return json({ error: "sign_in_required", message: "Google sign-in is not connected yet." }, 401);
    const gate = await requireAccount(request, env, "/");
    if (gate.response) return gate.response;
    const order = await currentOrder(env, gate.account.email);
    const view = planView(order, env);
    if (!view.paid) return json({ error: "studio_required" }, 403);
    let body;
    try { body = await request.json(); } catch { return json({ error: "invalid_request" }, 400); }
    const format = String(body.format || "");
    const requestId = String(body.request_id || "");
    if (!["wav", "midi"].includes(format) || !/^[0-9a-f-]{16,64}$/i.test(requestId)) return json({ error: "invalid_request" }, 400);
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS export_grants (id TEXT PRIMARY KEY, user_email TEXT NOT NULL, format TEXT NOT NULL, grant_hash TEXT NOT NULL, expires_at TEXT NOT NULL, consumed INTEGER NOT NULL DEFAULT 0)").run();
    if (body.grant) {
      const spent = await env.DB.prepare("UPDATE export_grants SET consumed=1 WHERE id=? AND user_email=? AND format=? AND grant_hash=? AND consumed=0 AND expires_at>?")
        .bind(requestId, gate.account.email, format, await sha256(String(body.grant)), new Date().toISOString()).run();
      if (!spent.meta?.changes) return json({ error: "invalid_grant" }, 403);
      return json({ grant: null, encode: true, expires_at: null });
    }
    const existing = await env.DB.prepare("SELECT expires_at FROM export_grants WHERE id=? AND user_email=?").bind(requestId, gate.account.email).first();
    if (existing) return json({ error: "request_used" }, 409);
    const grant = token(24);
    const expires = new Date(Date.now() + 60_000).toISOString();
    await env.DB.prepare("INSERT INTO export_grants (id,user_email,format,grant_hash,expires_at,consumed) VALUES (?,?,?,?,?,0)")
      .bind(requestId, gate.account.email, format, await sha256(grant), expires).run();
    return json({ grant, expires_at: expires, encode: false });
  }

  if (path === "/api/pay/checkout" && (method === "GET" || method === "POST")) {
    const plan = method === "GET" ? searchParams.get("plan") : String((await request.json().catch(() => ({}))).plan || "");
    if (!TIERS[plan]) return json({ error: "invalid_plan" }, 400);
    const next = `/api/pay/checkout?plan=${encodeURIComponent(plan)}`;
    const gate = await requireAccount(request, env, next);
    if (gate.response) return gate.response;
    if (!paymentReady(env)) return wantsHtml(request) ? redirect(`${originOf(request)}/pricing/?checkout=not_connected`) : json({ error: "api_key_missing", message: "Checkout is not connected yet." }, 503);
    const account = gate.account;
    await recordEvent(env, "checkout_started", "/pricing/", { plan });
    const created = await waffo(env, "/v1/checkout/sessions", {
      amount: TIERS[plan].cents,
      currency: "USD",
      interval: TIERS[plan].interval,
      customer_email: account.email,
      client_reference_id: (await accountFor(env, account.email))?.id || account.email,
      success_url: `${originOf(request)}/account/?checkout=success`,
      cancel_url: `${originOf(request)}/pricing/?checkout=cancelled`,
      metadata: { shipsite_project_id: env.SHIPSITE_PROJECT_ID || "", shipsite_tier_id: plan },
    }).catch((error) => error);
    if (created instanceof Error || !created.checkout_url && !created.url) return json({ error: "checkout_failed", message: created.message || "Checkout failed" }, 502);
    const checkoutUrl = created.checkout_url || created.url;
    return wantsHtml(request) ? redirect(checkoutUrl) : json({ checkout_url: checkoutUrl });
  }

  if (path === "/api/pay/portal" && method === "GET") {
    const gate = await requireAccount(request, env, "/api/pay/portal");
    if (gate.response) return gate.response;
    const order = await currentOrder(env, gate.account.email);
    if (!order?.provider_order_id || !paymentReady(env)) return wantsHtml(request) ? redirect(`${originOf(request)}/account/?portal=unavailable`) : json({ error: "no_subscription" }, 404);
    const issued = await waffo(env, "/v1/customer-portal/sessions", { order_id: order.provider_order_id, return_url: `${originOf(request)}/account/` }).catch((error) => error);
    if (issued instanceof Error || !issued.url) return json({ error: "portal_unavailable" }, 502);
    return wantsHtml(request) ? redirect(issued.url) : json({ url: issued.url });
  }

  if (path === "/api/pay/webhook" && method === "POST") {
    const raw = await request.text();
    const event = await verifyWebhook(raw, request).catch(() => null);
    if (!event) return json({ error: "invalid_signature" }, 400);
    const inserted = await env.DB.prepare("INSERT OR IGNORE INTO events (id,provider,event_type,created_at) VALUES (?,?,?,?)")
      .bind(event.id, "waffo", event.type, Math.floor(Date.now() / 1000)).run();
    if (!inserted.meta?.changes) return json({ ok: true, duplicate: true });
    const data = event.data || {};
    const email = String(data.customer?.email || data.customer_email || "").toLowerCase();
    const tier = data.metadata?.shipsite_tier_id || "studio";
    if (email && TIERS[tier]) {
      let account = await accountFor(env, email);
      const now = Math.floor(Date.now() / 1000);
      if (!account) {
        const id = token(16);
        await env.DB.prepare("INSERT INTO accounts (id,email,created_at,updated_at) VALUES (?,?,?,?)").bind(id, email, now, now).run();
        account = { id };
      }
      const refunded = /refund|expire/i.test(event.type);
      const cancelled = /cancel/i.test(event.type);
      const active = /paid|complete|active|renew/i.test(event.type) && !refunded && !cancelled;
      const period = tier === "studio-annual" ? 365 * 86400 : 30 * 86400;
      await env.DB.prepare("INSERT INTO orders (id,user_id,user_email,tier,state,provider,provider_order_id,provider_event_id,amount_usd,created_at,updated_at,expires_at,cancel_at_period_end) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(token(16), account.id, email, tier, refunded ? "refunded" : cancelled ? "cancelled" : active ? "active" : "pending", "waffo", data.id || data.uuid || null, event.id, TIERS[tier].cents, now, now, active ? now + period : null, cancelled ? 1 : 0).run();
      if (active) await recordEvent(env, "purchase", "/account/", { plan: tier, amount_usd: TIERS[tier].cents / 100 });
      if (refunded) await recordEvent(env, "refund", "/account/", { plan: tier, amount_usd: TIERS[tier].cents / 100 });
    }
    return json({ ok: true });
  }

  return json({ error: "not_found" }, 404);
}
