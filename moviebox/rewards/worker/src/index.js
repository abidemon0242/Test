const DAILY_POINTS = 500;
const STREAK_BONUS = 1000;

const CATALOG = {
  premium_1d: { title: "Premium — 1 day", cost: 300, days: 1 },
  premium_7d: { title: "Premium — 7 days", cost: 1000, days: 7 },
  premium_30d: { title: "Premium — 30 days", cost: 4000, days: 30 },
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function b64url(input) {
  return Uint8Array.from(atob(input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - input.length % 4) % 4)), c => c.charCodeAt(0));
}

let firebaseKeys = null;
let firebaseKeysFetchedAt = 0;
async function authenticate(request, projectId) {
  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const parts = token.split(".");
  if (!projectId || parts.length !== 3) return null;
  try {
    const head = JSON.parse(new TextDecoder().decode(b64url(parts[0])));
    const payload = JSON.parse(new TextDecoder().decode(b64url(parts[1])));
    const now = Math.floor(Date.now() / 1000);
    if (head.alg !== "RS256" || !head.kid || !payload.sub || payload.sub.length > 128 ||
        payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}` ||
        !payload.exp || payload.exp <= now || !payload.iat || payload.iat > now + 60 ||
        !payload.auth_time || payload.auth_time > now + 60) return null;
    if (!firebaseKeys || Date.now() - firebaseKeysFetchedAt > 3600000) {
      const response = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com");
      if (!response.ok) return null;
      firebaseKeys = (await response.json()).keys || [];
      firebaseKeysFetchedAt = Date.now();
    }
    const jwk = firebaseKeys.find(k => k.kid === head.kid);
    if (!jwk) return null;
    const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
    return valid ? String(payload.sub) : null;
  } catch { return null; }
}

function utcDate() {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(a, b) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}

async function getWallet(db, userId) {
  await db.prepare("INSERT OR IGNORE INTO wallets(user_id) VALUES (?)").bind(userId).run();
  const row = await db.prepare("SELECT balance FROM wallets WHERE user_id = ?").bind(userId).first();
  return row?.balance ?? 0;
}

async function me(db, userId) {
  const balance = await getWallet(db, userId);
  const rows = await db.prepare("SELECT claim_date FROM checkins WHERE user_id = ? ORDER BY claim_date DESC LIMIT 40").bind(userId).all();
  const dates = (rows.results || []).map(x => x.claim_date);
  let streak = 0;
  const today = utcDate();
  let expected = dates[0] === today ? today : new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  for (const date of dates) {
    if (date !== expected) break;
    streak++;
    expected = new Date(Date.parse(expected + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);
  }
  const premium = await db.prepare("SELECT MAX(expires_at) AS expires_at FROM redemptions WHERE user_id = ? AND status = 'active' AND expires_at > ?").bind(userId, new Date().toISOString()).first();
  return { balance, streak, checkedInToday: dates.includes(today), dailyReward: DAILY_POINTS, nextStreakBonusAt: Math.ceil((streak + 1) / 7) * 7, premiumActive: Boolean(premium?.expires_at), premiumExpiresAt: premium?.expires_at ?? null, catalogue: CATALOG };
}

async function checkIn(db, userId) {
  const today = utcDate();
  const before = await me(db, userId);
  if (before.checkedInToday) return { ...(await me(db, userId)), claimed: false, message: "Already checked in today." };

  const nextStreak = before.streak + 1;
  const bonus = nextStreak > 0 && nextStreak % 7 === 0 ? STREAK_BONUS : 0;
  const total = DAILY_POINTS + bonus;

  const result = await db.batch([
    db.prepare("INSERT OR IGNORE INTO checkins(user_id, claim_date) VALUES (?, ?)").bind(userId, today),
    db.prepare("UPDATE wallets SET balance = balance + ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND changes() = 1").bind(total, userId),
    db.prepare("INSERT INTO reward_ledger(user_id, amount, reason, reference_id) SELECT ?, ?, ?, ? WHERE changes() = 1").bind(userId, DAILY_POINTS, "daily_checkin", today),
    ...(bonus ? [db.prepare("INSERT INTO reward_ledger(user_id, amount, reason, reference_id) SELECT ?, ?, ?, ? WHERE changes() = 1").bind(userId, bonus, "seven_day_streak", today)] : []),
  ]);
  const claimed = (result[0]?.meta?.changes || 0) === 1;
  return { ...(await me(db, userId)), claimed, awarded: claimed ? total : 0, streakBonus: claimed ? bonus : 0 };
}

async function redeem(db, userId, body) {
  const reward = CATALOG[body.rewardId];
  if (!reward) return json({ error: "Unknown reward." }, 400);
  const id = crypto.randomUUID();
  const now = new Date();
  const current = await db.prepare("SELECT MAX(expires_at) AS expires_at FROM redemptions WHERE user_id = ? AND status = 'active' AND expires_at > ?").bind(userId, now.toISOString()).first();
  const startsAt = current?.expires_at ? new Date(current.expires_at) : now;
  const expires = new Date(startsAt.getTime() + reward.days * 86400000).toISOString();

  const results = await db.batch([
    db.prepare("UPDATE wallets SET balance = balance - ?, updated_at = CURRENT_TIMESTAMP WHERE user_id = ? AND balance >= ?").bind(reward.cost, userId, reward.cost),
    db.prepare("INSERT INTO redemptions(id, user_id, reward_id, points_spent, expires_at) SELECT ?, ?, ?, ?, ? WHERE changes() = 1").bind(id, userId, body.rewardId, reward.cost, expires),
    db.prepare("INSERT INTO reward_ledger(user_id, amount, reason, reference_id) SELECT ?, ?, ?, ? WHERE changes() = 1").bind(userId, -reward.cost, "premium_redemption", id),
  ]);
  if ((results[0]?.meta?.changes || 0) !== 1) {
    return json({ error: "Not enough points.", balance: await getWallet(db, userId) }, 409);
  }
  return json({ success: true, redemption: { id, ...reward, expiresAt: expires }, balance: await getWallet(db, userId) });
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
    const userId = await authenticate(request, env.FIREBASE_PROJECT_ID);
    if (!userId) return json({ error: "Authentication required." }, 401);
    if (!env.DB) return json({ error: "Database binding DB is missing." }, 500);

    const url = new URL(request.url);
    let response;
    if (url.pathname === "/api/rewards/me" && request.method === "GET") {
      response = json(await me(env.DB, userId));
    } else if (url.pathname === "/api/rewards/check-in" && request.method === "POST") {
      response = json(await checkIn(env.DB, userId));
    } else if (url.pathname === "/api/rewards/redeem" && request.method === "POST") {
      let body;
      try { body = await request.json(); } catch { return json({ error: "Invalid JSON." }, 400); }
      response = await redeem(env.DB, userId, body || {});
    } else {
      response = json({ error: "Not found." }, 404);
    }
    const outHeaders = new Headers(response.headers);
    for (const [key, value] of Object.entries(headers)) outHeaders.set(key, value);
    return new Response(response.body, { status: response.status, headers: outHeaders });
  },
};
