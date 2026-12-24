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
function cookie(name, value, maxAge, secure, httpOnly = true) {
  return `${name}=${encodeURIComponent(value)}; Path=/; ${httpOnly ? "HttpOnly; " : ""}SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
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
const STRIPE_API = "https://api.stripe.com/v1";
function stripeKey(env) {
  return env.SHIPSITE_ENVIRONMENT === "production" ? env.PAYMENT_SECRET_KEY : env.PAYMENT_TEST_SECRET_KEY;
}
function checkoutAttribution(searchParams) {
  const plain = /^[a-z0-9][a-z0-9_.-]{0,39}$/i;
  const out = {};
  const ref = searchParams.get("sfr") || "";
  const offer = searchParams.get("offer") || "";
  const variant = searchParams.get("variant") || "";
  const moment = searchParams.get("moment") || "";
  if (/^[a-f0-9]{16}$/i.test(ref)) out.shipsite_ref = ref;
  if (plain.test(offer)) out.shipsite_offer = offer;
  if (plain.test(variant)) out.shipsite_variant = variant;
  if (["wait", "export", "limit", "result"].includes(moment)) out.shipsite_moment = moment;
  return out;
}
function paymentReady(env) {
  const key = stripeKey(env);
  return Boolean(key && (env.SHIPSITE_ENVIRONMENT === "production" ? key.startsWith("sk_live_") || key.startsWith("rk_live_") : key.startsWith("sk_test_") || key.startsWith("rk_test_")));
}
function liveMode(env) {
  const key = stripeKey(env) || "";
  return key.startsWith("sk_live_") || key.startsWith("rk_live_");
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
    "SELECT user_email, user_sub, user_name, user_picture, expires_at FROM shipsite_sessions WHERE token_hash=? AND expires_at>?",
  ).bind(await sha256(value), new Date().toISOString()).first().catch(() => null);
  if (!row) return null;
  return {
    email: String(row.user_email).toLowerCase(),
    sub: row.user_sub,
    name: row.user_name || "",
    picture: row.user_picture || "",
    token: value,
  };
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
  await db.prepare("CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT NOT NULL, props TEXT NOT NULL, environment TEXT, occurred_at TEXT NOT NULL, sid TEXT, created_at TEXT NOT NULL)").run();
  const cols = await db.prepare("PRAGMA table_info(shipsite_events)").all();
  const names = new Set((cols.results || []).map((row) => String(row.name)));
  if (!names.has("environment")) await db.prepare("ALTER TABLE shipsite_events ADD COLUMN environment TEXT").run();
  if (!names.has("occurred_at")) await db.prepare("ALTER TABLE shipsite_events ADD COLUMN occurred_at TEXT").run();
  if (!names.has("sid")) await db.prepare("ALTER TABLE shipsite_events ADD COLUMN sid TEXT").run();
}

async function recordEvent(env, name, path, props) {
  if (!env.DB) return;
  const stamped = { ...(props || {}), environment: String(env.SHIPSITE_ENVIRONMENT || "production") };
  delete stamped.sid;
  const when = new Date().toISOString();
  try {
    await ensureEventsTable(env.DB);
    await env.DB.prepare("INSERT INTO shipsite_events (id,name,path,props,environment,occurred_at,sid,created_at) VALUES (?,?,?,?,?,?,?,?)")
      .bind(`evs_${token(8)}`, name, path, JSON.stringify(stamped), stamped.environment, when, "", when).run();
  } catch { /* analytics must never fail the page */ }
}

function formBody(fields) {
  const body = new URLSearchParams();
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined || value === null) continue;
    body.set(key, String(value));
  }
  return body;
}
async function stripe(env, path, fields, method = "POST") {
  const key = stripeKey(env);
  if (!key) throw Object.assign(new Error("api_key_missing"), { status: 503 });
  const response = await fetch(`${STRIPE_API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${key}`,
      ...(method === "GET" ? {} : { "content-type": "application/x-www-form-urlencoded" }),
    },
    body: method === "GET" ? undefined : formBody(fields || {}),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result?.error?.message || "payment_provider_error");
  return result;
}
async function stripeGet(env, path) {
  return stripe(env, path, null, "GET");
}
async function ensureStripeCustomer(env, email) {
  const listed = await stripeGet(env, `/customers?email=${encodeURIComponent(email)}&limit=1`);
  if (listed.data?.[0]?.id) return listed.data[0].id;
  const created = await stripe(env, "/customers", { email, "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID || "" });
  return created.id;
}
async function firstTimeBuyer(env, email) {
  const customer = await ensureStripeCustomer(env, email);
  const subs = await stripeGet(env, `/subscriptions?customer=${encodeURIComponent(customer)}&status=all&limit=1`);
  if (subs.data?.length) return false;
  const invoices = await stripeGet(env, `/invoices?customer=${encodeURIComponent(customer)}&limit=1`);
  return !(invoices.data || []).some((invoice) => invoice.paid || invoice.amount_paid > 0);
}
async function ensureStripePrice(env, plan) {
  const tier = TIERS[plan];
  const project = env.SHIPSITE_PROJECT_ID;
  const query = new URLSearchParams({
    active: "true",
    limit: "100",
    "metadata[shipsite_project_id]": project,
    "metadata[shipsite_tier_id]": plan,
  });
  const listed = await stripeGet(env, `/prices?${query}`);
  const existing = (listed.data || []).find((price) => Number(price.unit_amount) === tier.cents && price.recurring?.interval === tier.interval && price.currency === "usd");
  if (existing) return existing.id;
  const productQuery = new URLSearchParams({ active: "true", limit: "100" });
  const products = await stripeGet(env, `/products?${productQuery}`);
  let product = (products.data || []).find((item) => item.metadata?.shipsite_project_id === project && item.metadata?.shipsite_tier_id === plan);
  if (!product) {
    product = await stripe(env, "/products", {
      name: `Gesturesynth ${tier.name}`,
      "metadata[shipsite_project_id]": project,
      "metadata[shipsite_tier_id]": plan,
    });
  }
  const price = await stripe(env, "/prices", {
    product: product.id,
    unit_amount: tier.cents,
    currency: "usd",
    "recurring[interval]": tier.interval,
    "metadata[shipsite_project_id]": project,
    "metadata[shipsite_tier_id]": plan,
  });
  return price.id;
}


function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}
function signaturesMatch(expected, signature) {
  if (!/^[0-9a-f]+$/i.test(signature) || signature.length !== expected.length || signature.length % 2) return false;
  const left = hexToBytes(expected);
  const right = hexToBytes(signature);
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left[i] ^ right[i];
  return diff === 0;
}
async function recordAnalytics(env, name, props) {
  if (!env.DB) return;
  const nowIso = new Date().toISOString();
  const environment = String(env.SHIPSITE_ENVIRONMENT || "production");
  try {
    await ensureEventsTable(env.DB);
    await env.DB.prepare("INSERT INTO shipsite_events (id,name,path,props,environment,occurred_at,sid,created_at) VALUES (?,?,?,?,?,?,?,?)")
      .bind(`evt_${token(8)}`, name, "/api/pay/webhook", JSON.stringify({ ...props, environment, provider: "stripe" }), environment, nowIso, "", nowIso).run();
  } catch { /* analytics must not undo a committed grant */ }
}

function projectMatches(metadata, env) {
  const tagged = String(metadata?.shipsite_project_id || "");
  const mine = String(env.SHIPSITE_PROJECT_ID || "");
  if (!mine) return false;
  return !tagged || tagged === mine;
}

function objectProject(object, env) {
  return projectMatches(object?.metadata, env);
}

function moneyCents(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function stripeId(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return String(value.id || "");
}

async function insertOrder(env, row) {
  const now = Math.floor(Date.now() / 1000);
  const withRef = "INSERT INTO orders (id,user_id,user_email,tier,state,provider,provider_order_id,provider_event_id,amount_usd,created_at,updated_at,expires_at,cancel_at_period_end,order_ref) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)";
  const withoutRef = "INSERT INTO orders (id,user_id,user_email,tier,state,provider,provider_order_id,provider_event_id,amount_usd,created_at,updated_at,expires_at,cancel_at_period_end) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)";
  const base = [row.id, row.user_id, row.user_email, row.tier, row.state, "stripe", row.provider_order_id, row.provider_event_id, row.amount_usd, row.created_at || now, row.updated_at || now, row.expires_at, row.cancel_at_period_end ? 1 : 0];
  try {
    await env.DB.prepare(withRef).bind(...base, row.order_ref || null).run();
  } catch (err) {
    if (!/order_ref|no such column/i.test(String(err))) throw err;
    await env.DB.prepare(withoutRef).bind(...base).run();
  }
}

async function orderByRef(env, orderRef) {
  if (!orderRef) return null;
  try {
    return await env.DB.prepare("SELECT * FROM orders WHERE order_ref=?").bind(orderRef).first();
  } catch (err) {
    if (!/order_ref|no such column/i.test(String(err))) throw err;
    return null;
  }
}

async function bindOrderRef(env, id, orderRef) {
  if (!id || !orderRef) return;
  try {
    await env.DB.prepare("UPDATE orders SET order_ref=? WHERE id=? AND (order_ref IS NULL OR order_ref=?)").bind(orderRef, id, orderRef).run();
  } catch (err) {
    if (!/order_ref|no such column/i.test(String(err))) throw err;
  }
}

/** Already-verified Stripe event. Shared by /api/pay/webhook and /api/pay/relay. No signature check. */
export async function fulfillStripeEvent(event, env) {
  if (!event?.id || !event?.type) return false;
  if (!env.DB) return false;
  const object = event.data?.object || {};
  if (event.livemode === true) {
    if (!liveMode(env)) return false;
  } else if (liveMode(env) && event.livemode === false) {
    return false;
  }
  const projectTagged = ["checkout.session", "subscription", "invoice", "charge", "payment_intent"].includes(String(object.object || ""));
  if (projectTagged && !objectProject(object, env) && !objectProject(object.subscription_details || {}, env) && !objectProject({ metadata: object.metadata }, env)) {
    return { received: true };
  }
  const email = String(object.customer_details?.email || object.customer_email || object.receipt_email || object.metadata?.buyer_email || "").toLowerCase();
  const tier = String(object.metadata?.shipsite_tier_id || object.metadata?.tier || object.subscription_details?.metadata?.shipsite_tier_id || "");
  const orderRef = String(object.metadata?.order_id || object.client_reference_id || object.subscription_details?.metadata?.order_id || "");
  const currency = String(object.currency || "usd").toLowerCase();
  const amount = Number(object.amount_total ?? object.amount_paid ?? object.amount ?? object.amount_received ?? 0);
  if (amount && currency && currency !== "usd") return false;
  const known = new Set(["checkout.session.completed", "customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "invoice.paid", "charge.refunded", "charge.refund.updated", "refund.created", "refund.updated"]);
  if (!known.has(event.type)) return { received: true };

  const prior = await env.DB.prepare("SELECT id FROM events WHERE id=?").bind(event.id).first().catch(() => null);
  if (prior) return { received: true };

  if (event.type === "checkout.session.completed") {
    if (String(object.payment_status || "") !== "paid" && String(object.payment_status || "") !== "no_payment_required") return false;
    if (!email || !tier || !orderRef) return false;
    if (String(object.metadata?.shipsite_project_id || "") !== String(env.SHIPSITE_PROJECT_ID || "")) return false;
    const saved = await env.DB.prepare("SELECT id, user_email, tier, amount_usd, state FROM orders WHERE order_ref=?").bind(orderRef).first().catch(() => null);
    if (!saved) return false;
    if (String(saved.user_email).toLowerCase() !== email) return false;
    if (saved.tier !== tier) return false;
    if (Number(saved.amount_usd) !== amount) return false;
    const account = await accountFor(env, email);
    const now = Math.floor(Date.now() / 1000);
    const period = tier === "studio-annual" ? 366 * 86400 : 32 * 86400;
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO events (id, provider, event_type, created_at) VALUES (?,?,?,?)").bind(event.id, "stripe", event.type, now),
      env.DB.prepare("UPDATE orders SET state='active', user_id=?, provider_order_id=?, provider_event_id=?, updated_at=?, expires_at=?, cancel_at_period_end=0 WHERE id=? AND state='pending'")
        .bind(account.id, String(object.subscription || object.payment_intent || object.id || ""), event.id, now, now + period, saved.id),
    ]);
    await recordAnalytics(env, "purchase", { order_id: await sha256(orderRef), tier, amount_usd: amount / 100, currency: "USD", provider: "stripe" });
    return { received: true };
  }

  if (event.type === "customer.subscription.deleted" || (event.type === "customer.subscription.updated" && ["canceled", "unpaid", "incomplete_expired"].includes(String(object.status || "")))) {
    if (!email && !orderRef) return false;
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare("INSERT OR IGNORE INTO events (id, provider, event_type, created_at) VALUES (?,?,?,?)").bind(event.id, "stripe", event.type, now).run();
    if (orderRef) {
      await env.DB.prepare("UPDATE orders SET state='cancelled', provider_event_id=?, updated_at=?, cancel_at_period_end=1 WHERE order_ref=? AND state='active'").bind(event.id, now, orderRef).run();
    } else {
      await env.DB.prepare("UPDATE orders SET state='cancelled', provider_event_id=?, updated_at=?, cancel_at_period_end=1 WHERE user_email=? AND state='active'").bind(event.id, now, email).run();
    }
    return { received: true };
  }

  if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.created") {
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare("INSERT OR IGNORE INTO events (id, provider, event_type, created_at) VALUES (?,?,?,?)").bind(event.id, "stripe", event.type, now).run();
    if (orderRef && object.current_period_end) {
      await env.DB.prepare("UPDATE orders SET expires_at=?, cancel_at_period_end=?, updated_at=?, provider_order_id=? WHERE order_ref=? AND state='active'")
        .bind(Number(object.current_period_end), object.cancel_at_period_end ? 1 : 0, now, String(object.id || ""), orderRef).run();
    }
    return { received: true };
  }

  if (event.type === "charge.refunded" || event.type.startsWith("refund.")) {
    const refund = event.type.startsWith("refund.") ? object : (object.refunds?.data?.[0] || {});
    const refundId = String(refund.id || object.id || event.id);
    const already = await env.DB.prepare("SELECT id FROM events WHERE id=?").bind(`refund:${refundId}`).first().catch(() => null);
    if (already) return { received: true };
    const refunded = Number(refund.amount || object.amount_refunded || amount || 0);
    const now = Math.floor(Date.now() / 1000);
    await env.DB.batch([
      env.DB.prepare("INSERT OR IGNORE INTO events (id, provider, event_type, created_at) VALUES (?,?,?,?)").bind(event.id, "stripe", event.type, now),
      env.DB.prepare("INSERT OR IGNORE INTO events (id, provider, event_type, created_at) VALUES (?,?,?,?)").bind(`refund:${refundId}`, "stripe", "refund", now),
    ]);
    if (orderRef) {
      await env.DB.prepare("UPDATE orders SET state='refunded', provider_event_id=?, updated_at=? WHERE order_ref=? AND state IN ('active','pending')").bind(refundId, now, orderRef).run();
    } else if (email) {
      await env.DB.prepare("UPDATE orders SET state='refunded', provider_event_id=?, updated_at=? WHERE user_email=? AND state IN ('active','pending')").bind(refundId, now, email).run();
    } else {
      return false;
    }
    await recordAnalytics(env, "refund", { order_id: await sha256(orderRef || refundId), tier: tier || "studio", amount_usd: refunded / 100, refund_id: refundId, provider: "stripe" });
    return { received: true };
  }

  if (event.type === "invoice.paid") {
    if (!email && !orderRef) return false;
    const now = Math.floor(Date.now() / 1000);
    const extend = object.lines?.data?.[0]?.period?.end || (now + 32 * 86400);
    await env.DB.prepare("INSERT OR IGNORE INTO events (id, provider, event_type, created_at) VALUES (?,?,?,?)").bind(event.id, "stripe", event.type, now).run();
    if (orderRef) {
      await env.DB.prepare("UPDATE orders SET provider_event_id=?, updated_at=?, expires_at=? WHERE order_ref=? AND state='active'").bind(event.id, now, Number(extend), orderRef).run();
    } else {
      await env.DB.prepare("UPDATE orders SET provider_event_id=?, updated_at=?, expires_at=? WHERE user_email=? AND state='active'").bind(event.id, now, Number(extend), email).run();
    }
    return { received: true };
  }

  return { received: true };
}

async function verifyWebhook(raw, request, env) {
  const header = request.headers.get("stripe-signature") || "";
  const timestamp = header.match(/t=([^,]+)/)?.[1];
  const signatures = [...header.matchAll(/v1=([^,]+)/g)].map((match) => match[1]);
  const secret = env.PAYMENT_WEBHOOK_SECRET;
  if (!timestamp || !signatures.length || !secret) return null;
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signed = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${raw}`)));
  const expected = [...signed].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const match = signatures.some((signature) => signaturesMatch(expected, signature));
  if (!match || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300) return null;
  const event = JSON.parse(raw);
  return event?.id && event?.type ? event : null;
}

export async function handleApi(request, env) {
  const url = new URL(request.url);
  const { pathname: path, searchParams } = url;
  const method = request.method;
  if (method === "OPTIONS") return new Response(null, { status: 204, headers: { allow: "GET, POST, OPTIONS" } });
  if (!env.DB && path !== "/api/auth/config" && path !== "/api/_site/integrations/payments" && path !== "/api/auth/google/start") return json({ error: "database_unavailable" }, 503);

  if (path === "/api/auth/config" && method === "GET") return json({ sign_in_ready: googleReady(env) });
  if (path === "/api/_site/integrations/payments" && method === "GET") return json({ configured: paymentReady(env), provider: "stripe", mode: liveMode(env) ? "live" : "test" });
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

  if (path === "/api/_site/results" && method === "GET") {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    let count = 0;
    try {
      await ensureEventsTable(env.DB);
      const row = await env.DB.prepare(
        "SELECT COUNT(*) AS n FROM shipsite_events WHERE name='task_complete' AND COALESCE(occurred_at, created_at) >= ?",
      ).bind(since).first();
      count = Number(row?.n || 0);
    } catch { count = 0; }
    return json({
      window_days: 7,
      results: Number.isFinite(count) ? count : 0,
      since,
      reviews: null,
    });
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
    // analytics is "aggregate": a client sid is never stored.
    const nowIso = new Date().toISOString();
    try {
      await ensureEventsTable(env.DB);
      await env.DB.prepare("INSERT INTO shipsite_events (id,name,path,props,environment,occurred_at,sid,created_at) VALUES (?,?,?,?,?,?,?,?)")
        .bind(`evt_${token(8)}`, name, String(body.path || url.pathname), JSON.stringify(props), environment, nowIso, "", nowIso).run();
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

  if (path === "/api/auth/logout" && (method === "POST" || method === "GET")) {
    const value = cookies(request)[COOKIE];
    if (value && env.DB) await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token_hash=?").bind(await sha256(value)).run().catch(() => {});
    const secure = url.protocol === "https:";
    const cleared = [cookie(COOKIE, "", 0, secure), cookie("shipsite_session_hint", "", 0, secure, false)];
    if (wantsHtml(request) || method === "GET") {
      return new Response(null, { status: 303, headers: { location: "/", "cache-control": "no-store", "set-cookie": cleared } });
    }
    return json({ ok: true, signedIn: false }, 200, { "set-cookie": cleared });
  }

  if (path === "/api/auth/me" && method === "GET") {
    const account = await session(request, env);
    if (!account) return json({ signedIn: false }, 401);
    const order = await currentOrder(env, account.email);
    const view = planView(order, env);
    return json({
      signedIn: true,
      user: { email: account.email, name: account.name || "", picture: account.picture || "" },
      plan: view.paid ? view.tier : "free",
      subscription: view.paid,
    });
  }

  if (path === "/api/pay/status" && method === "GET") {
    const key = stripeKey(env) || "";
    const products = {};
    if (paymentReady(env)) {
      for (const id of Object.keys(TIERS)) {
        products[id] = await ensureStripePrice(env, id).catch(() => null);
      }
    } else {
      for (const id of Object.keys(TIERS)) products[id] = null;
    }
    return json({
      keysBound: paymentReady(env),
      mode: key.startsWith("sk_live_") || key.startsWith("rk_live_") ? "live" : "test",
      project: env.SHIPSITE_PROJECT_ID || null,
      products,
    });
  }

  if (path === "/api/pay/plan" && method === "GET") {
    if (searchParams.get("session_id")) {
      const order = await env.DB.prepare("SELECT tier,state FROM orders WHERE provider_order_id=? OR provider_event_id=?").bind(searchParams.get("session_id"), searchParams.get("session_id")).first();
      const status = !order ? "pending" : order.state === "refunded" ? "refunded" : order.state === "cancelled" ? "canceled" : order.state === "active" ? "active" : "pending";
      return json({ status, plan: order?.tier || null, paid: status === "active" });
    }
    const account = await session(request, env);
    const order = account ? await currentOrder(env, account.email) : null;
    return json({ ...planView(order, env), offers: [], plans: plansCatalog() });
  }

  if (path === "/api/export/authorize" && method === "POST") {
    if (!paymentReady(env)) return json({ error: "api_key_missing", message: "Checkout is not connected yet." }, 503);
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
    // Record the buy click before the account gate: a visitor who is not
    // signed in is redirected, and the event still has to land.
    try { await recordEvent(env, "checkout", "/pricing/", { plan, where: "pricing" }); } catch { /* the redirect still happens */ }
    const gate = await requireAccount(request, env, next);
    if (gate.response) return gate.response;
    if (!paymentReady(env)) return wantsHtml(request) ? redirect(`${originOf(request)}/pricing/?checkout=not_connected`) : json({ error: "api_key_missing", message: "Checkout is not connected yet." }, 503);
    const account = gate.account;
    await recordEvent(env, "checkout_started", "/pricing/", { plan });
    const priceId = await ensureStripePrice(env, plan).catch((error) => error);
    if (priceId instanceof Error) return json({ error: "checkout_failed", message: priceId.message || "Checkout failed" }, 502);
    const buyer = await accountFor(env, account.email);
    if (!buyer) return json({ error: "account_missing" }, 401);
    const orderRef = token(16);
    const orderId = token(16);
    const started = Math.floor(Date.now() / 1000);
    const projectId = env.SHIPSITE_PROJECT_ID || "";
    await insertOrder(env, {
      id: orderId,
      user_id: buyer.id,
      user_email: account.email,
      tier: plan,
      state: "pending",
      provider_order_id: orderRef,
      provider_event_id: null,
      amount_usd: TIERS[plan].cents,
      created_at: started,
      updated_at: started,
      expires_at: null,
      cancel_at_period_end: 0,
      order_ref: orderRef,
    });
    const session = {
      mode: "subscription",
      customer_email: account.email,
      client_reference_id: orderRef,
      customer: await ensureStripeCustomer(env, account.email),
      success_url: `${originOf(request)}/api/pay/return?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${originOf(request)}/pricing/?checkout=cancelled`,
      "line_items[0][price]": priceId,
      "line_items[0][quantity]": "1",
      "metadata[shipsite_project_id]": projectId,
      "metadata[shipsite_tier_id]": plan,
      "metadata[shipsite_plan]": plan,
      "metadata[order_id]": orderRef,
      "metadata[buyer_email]": account.email,
      "subscription_data[metadata][shipsite_project_id]": projectId,
      "subscription_data[metadata][shipsite_tier_id]": plan,
      "subscription_data[metadata][shipsite_plan]": plan,
      "subscription_data[metadata][order_id]": orderRef,
      "subscription_data[metadata][buyer_email]": account.email,
    };
    if (plan === "studio" && await firstTimeBuyer(env, account.email)) {
      session["subscription_data[trial_period_days]"] = "7";
    }
    if (session.mode === "payment") {
      session["payment_intent_data[metadata][shipsite_project_id]"] = projectId;
      session["payment_intent_data[metadata][shipsite_tier_id]"] = plan;
      session["payment_intent_data[metadata][order_id]"] = orderRef;
      session["payment_intent_data[metadata][buyer_email]"] = account.email;
    }
    for (const [key, value] of Object.entries(checkoutAttribution(searchParams))) {
      session[`metadata[${key}]`] = value;
      session[`subscription_data[metadata][${key}]`] = value;
    }
    const created = await stripe(env, "/checkout/sessions", session).catch((error) => error);
    if (created instanceof Error || !created.url) return json({ error: "checkout_failed", message: created.message || "Checkout failed" }, 502);
    if (created.id) {
      await env.DB.prepare("UPDATE orders SET provider_order_id=?, updated_at=? WHERE id=? AND state='pending'")
        .bind(created.id, Math.floor(Date.now() / 1000), orderId).run().catch(() => null);
    }
    return wantsHtml(request) ? redirect(created.url) : json({ checkout_url: created.url });
  }

  if (path === "/api/pay/return" && method === "GET") {
    const sessionId = searchParams.get("session_id") || "";
    const gate = await requireAccount(request, env, `/api/pay/return?session_id=${encodeURIComponent(sessionId)}`);
    if (gate.response) return gate.response;
    if (!paymentReady(env) || !sessionId.startsWith("cs_")) return redirect(`${originOf(request)}/account/?checkout=missing`);
    const session = await stripeGet(env, `/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=subscription`).catch(() => null);
    const email = String(session?.customer_details?.email || session?.customer_email || "").toLowerCase();
    const tier = session?.metadata?.shipsite_tier_id || session?.metadata?.shipsite_plan || "";
    const signedIn = gate.account.email === email;
    const paid = session && signedIn && TIERS[tier] && (session.status === "complete" || session.payment_status === "paid" || session.payment_status === "no_payment_required");
    if (!paid) return redirect(`${originOf(request)}/account/?checkout=unconfirmed`);
    const now = Math.floor(Date.now() / 1000);
    const account = await accountFor(env, email);
    if (!account) return redirect(`${originOf(request)}/account/?checkout=unconfirmed`);
    const customer = typeof session.customer === "string" ? session.customer : session.customer?.id || null;
    const subscription = typeof session.subscription === "string" ? session.subscription : session.subscription?.id || null;
    const periodEnd = Number(session.subscription?.current_period_end || 0) || now + (tier === "studio" ? 7 * 86400 : 365 * 86400);
    const amountCents = Number(session.amount_total ?? 0);
    const orderRef = String(session.metadata?.order_id || session.client_reference_id || "");
    const pending = orderRef
      ? await env.DB.prepare("SELECT id FROM orders WHERE order_ref=? AND user_email=? AND state='pending'").bind(orderRef, email).first().catch(() => null)
      : await env.DB.prepare("SELECT id FROM orders WHERE provider_order_id=? AND user_email=? AND state='pending'").bind(session.id, email).first().catch(() => null);
    if (pending) {
      // Keep the checkout session id in provider_order_id. /api/pay/plan looks
      // the return up by that id; overwriting it left a paid order as pending.
      await env.DB.prepare("UPDATE orders SET state='active', amount_usd=?, updated_at=?, expires_at=? WHERE id=?")
        .bind(amountCents, now, periodEnd, pending.id).run();
    } else {
      await env.DB.prepare("INSERT OR IGNORE INTO orders (id,user_id,user_email,tier,state,provider,provider_order_id,provider_event_id,amount_usd,created_at,updated_at,expires_at,cancel_at_period_end) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)")
        .bind(token(16), account.id, email, tier, "active", "stripe", session.id, null, amountCents, now, now, periodEnd, 0).run();
    }
    await recordEvent(env, "purchase", "/account/", { tier, plan: tier, amount_usd: amountCents / 100 });
    return redirect(`${originOf(request)}/account/?checkout=success`);
  }

  if (path === "/api/pay/portal" && method === "GET") {
    const gate = await requireAccount(request, env, "/api/pay/portal");
    if (gate.response) return gate.response;
    if (!paymentReady(env)) return wantsHtml(request) ? redirect(`${originOf(request)}/account/?portal=unavailable`) : json({ error: "no_subscription" }, 404);
    const customer = await ensureStripeCustomer(env, gate.account.email);
    const issued = await stripe(env, "/billing_portal/sessions", { customer, return_url: `${originOf(request)}/account/` }).catch((error) => error);
    if (issued instanceof Error || !issued.url) return json({ error: "portal_unavailable" }, 502);
    return wantsHtml(request) ? redirect(issued.url) : json({ url: issued.url });
  }

  if (path === "/api/pay/webhook" && method === "POST") {
    const raw = await request.text();
    const event = await verifyWebhook(raw, request, env).catch(() => null);
    if (!event) return json({ error: "invalid_signature" }, 400);
    const result = await fulfillStripeEvent(event, env);
    if (!result || result.ok === false) return json({ error: result?.error || "fulfillment_failed" }, result?.status || 500);
    return json(result);
  }

  return json({ error: "not_found" }, 404);
}
