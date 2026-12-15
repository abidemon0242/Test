const DAILY_POINTS = 500;
const STREAK_BONUS = 1000;
const SESSION_DAYS = 30;

const CATALOG = {
  premium_1d: { title: "App Premium — 1 day", cost: 300, days: 1 },
  premium_7d: { title: "App Premium — 7 days", cost: 1000, days: 7 },
};

const encoder = new TextEncoder();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
    },
  });
}

function encodeBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), char => char.charCodeAt(0));
}

async function sessionKey(secret, usages) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usages,
  );
}

async function issueSession(installationId, secret) {
  const digest = await crypto.subtle.digest("SHA-256", encoder.encode(installationId.toLowerCase()));
  const subject = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + SESSION_DAYS * 86400;
  const payload = encodeBase64Url(encoder.encode(JSON.stringify({
    sub: subject,
    iss: "cineshelf",
    iat: now,
    exp: expiresAt,
  })));
  const key = await sessionKey(secret, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return { token: payload + "." + encodeBase64Url(new Uint8Array(signature)), expiresAt };
}

async function authenticate(request, secret) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const parts = token.split(".");
  if (!secret || parts.length !== 2) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(decodeBase64Url(parts[0])));
    const now = Math.floor(Date.now() / 1000);
    if (payload.iss !== "cineshelf" || typeof payload.sub !== "string" ||
        !/^[a-f0-9]{64}$/.test(payload.sub) || !Number.isInteger(payload.exp) ||
        payload.exp <= now || !Number.isInteger(payload.iat) || payload.iat > now + 60) {
      return null;
    }
    const key = await sessionKey(secret, ["verify"]);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      decodeBase64Url(parts[1]),
      encoder.encode(parts[0]),
    );
    return valid ? payload.sub : null;
  } catch {
    return null;
  }
}

function dhakaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

async function getWallet(db, userId) {
  await db.prepare("INSERT OR IGNORE INTO wallets(user_id) VALUES (?)").bind(userId).run();
  const row = await db.prepare("SELECT balance FROM wallets WHERE user_id = ?").bind(userId).first();
  return row?.balance ?? 0;
}

async function me(db, userId) {
  const balance = await getWallet(db, userId);
  const rows = await db.prepare(
    "SELECT claim_date FROM checkins WHERE user_id = ? ORDER BY claim_date DESC LIMIT 40"
  ).bind(userId).all();
  const dates = (rows.results || []).map(row => row.claim_date);
  let streak = 0;
  const today = dhakaDate();
  let expected = dates[0] === today
    ? today
    : new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  for (const date of dates) {
    if (date !== expected) break;
    streak++;
    expected = new Date(Date.parse(expected + "T00:00:00Z") - 86400000)
      .toISOString().slice(0, 10);
  }
  const premium = await db.prepare(
    "SELECT MAX(expires_at) AS expires_at FROM redemptions WHERE user_id = ? AND status = 'active' AND expires_at > ?"
  ).bind(userId, new Date().toISOString()).first();
  return {
    balance,
    streak,
    checkedInToday: dates.includes(today),
    dailyReward: DAILY_POINTS,
    nextStreakBonusAt: (Math.floor(streak / 7) + 1) * 7,
    premiumActive: Boolean(premium?.expires_at),
    premiumExpiresAt: premium?.expires_at ?? null,
    catalogue: CATALOG,
  };
}

async function checkIn(db, userId) {
  const today = dhakaDate();
  const before = await me(db, userId);
  if (before.checkedInToday) {
    return { ...(await me(db, userId)), claimed: false, awarded: 0, message: "Already checked in today." };
  }

  const nextStreak = before.streak + 1;
  const bonus = nextStreak > 0 && nextStreak % 7 === 0 ? STREAK_BONUS : 0;
  const total = DAILY_POINTS + bonus;
  const result = await db.batch([
    db.prepare("INSERT OR IGNORE INTO checkins(user_id, claim_date) VALUES (?, ?)")
      .bind(userId, today),
    db.prepare("UPDATE wallets SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND changes() = 1")
      .bind(total, userId),
    db.prepare("INSERT INTO reward_ledger(user_id, amount, reason, reference_id) SELECT ?, ?, ?, ? WHERE changes() = 1")
      .bind(userId, DAILY_POINTS, "daily_checkin", today),
    ...(bonus ? [
      db.prepare("INSERT INTO reward_ledger(user_id, amount, reason, reference_id) SELECT ?, ?, ?, ? WHERE changes() = 1")
        .bind(userId, bonus, "seven_day_streak", today),
    ] : []),
  ]);
  const claimed = (result[0]?.meta?.changes || 0) === 1;
  return {
    ...(await me(db, userId)),
    claimed,
    awarded: claimed ? total : 0,
    streakBonus: claimed ? bonus : 0,
  };
}

async function redeem(db, userId, body) {
  const reward = CATALOG[body?.rewardId];
  if (!reward) return json({ error: "Unknown reward." }, 400);

  await getWallet(db, userId);
  const id = crypto.randomUUID();
  const now = new Date();
  const current = await db.prepare(
    "SELECT MAX(expires_at) AS expires_at FROM redemptions WHERE user_id = ? AND status = 'active' AND expires_at > ?"
  ).bind(userId, now.toISOString()).first();
  const startsAt = current?.expires_at ? new Date(current.expires_at) : now;
  const expires = new Date(startsAt.getTime() + reward.days * 86400000).toISOString();

  const results = await db.batch([
    db.prepare("UPDATE wallets SET balance = balance - ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND balance >= ?")
      .bind(reward.cost, userId, reward.cost),
    db.prepare("INSERT INTO redemptions(id, user_id, reward_id, points_spent, expires_at) SELECT ?, ?, ?, ?, ? WHERE changes() = 1")
      .bind(id, userId, body.rewardId, reward.cost, expires),
    db.prepare("INSERT INTO reward_ledger(user_id, amount, reason, reference_id) SELECT ?, ?, ?, ? WHERE changes() = 1")
      .bind(userId, -reward.cost, "premium_redemption", id),
  ]);
  if ((results[0]?.meta?.changes || 0) !== 1) {
    return json({ error: "Not enough points.", balance: await getWallet(db, userId) }, 409);
  }
  return json({
    success: true,
    redemption: { id, ...reward, expiresAt: expires },
    balance: await getWallet(db, userId),
  });
}

function withCors(response, headers) {
  const outHeaders = new Headers(response.headers);
  for (const [key, value] of Object.entries(headers)) outHeaders.set(key, value);
  return new Response(response.body, { status: response.status, headers: outHeaders });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("origin");
    const headers = {
      "access-control-allow-origin": env.APP_ORIGIN && origin === env.APP_ORIGIN ? origin : "*",
      "access-control-allow-headers": "authorization, content-type",
      "access-control-allow-methods": "GET, POST, OPTIONS",
      "vary": "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });

    const url = new URL(request.url);
    if (url.pathname === "/api/anonymous/session" && request.method === "POST") {
      if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 32) {
        return withCors(json({ error: "Rewards session service is not configured." }, 503), headers);
      }
      let body;
      try { body = await request.json(); } catch {
        return withCors(json({ error: "Invalid JSON." }, 400), headers);
      }
      const installationId = typeof body?.installationId === "string" ? body.installationId : "";
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(installationId)) {
        return withCors(json({ error: "A valid app installation ID is required." }, 400), headers);
      }
      const session = await issueSession(installationId, env.SESSION_SECRET);
      return withCors(json(session), headers);
    }

    const userId = await authenticate(request, env.SESSION_SECRET);
    if (!userId) return withCors(json({ error: "Anonymous session required." }, 401), headers);
    if (!env.DB) return withCors(json({ error: "Database binding DB is missing." }, 500), headers);

    let response;
    if (url.pathname === "/api/rewards/me" && request.method === "GET") {
      response = json(await me(env.DB, userId));
    } else if (url.pathname === "/api/rewards/check-in" && request.method === "POST") {
      response = json(await checkIn(env.DB, userId));
    } else if (url.pathname === "/api/rewards/redeem" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch {
        return withCors(json({ error: "Invalid JSON." }, 400), headers);
      }
      response = await redeem(env.DB, userId, body || {});
    } else {
      response = json({ error: "Not found." }, 404);
    }
    return withCors(response, headers);
  },
};
