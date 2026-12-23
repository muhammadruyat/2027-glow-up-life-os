/* ============================================================
   2027 Glow-Up & Life OS — Pages Functions (advanced mode)
   _worker.js di root output: /api/* ditangani di sini, sisanya
   diteruskan ke aset statis (env.ASSETS).
   Database: Cloudflare D1 binding "DB" (2027-glow-up-life-os-db).
   Auth: email + password (PBKDF2-SHA256 + salt per user),
   sesi token acak, yang disimpan di D1 hanya hash SHA-256-nya,
   cookie HttpOnly + Secure + SameSite=Lax.
   Skema: migrations/0001_init.sql (juga dibuat idempoten di sini
   agar deploy pertama tidak error sebelum migrasi manual).
   © nadasaurus
   ============================================================ */

const VERSION = 8;
const SESSION_COOKIE = "lifeos_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 hari
const PBKDF2_ITERATIONS = 100000;
const MAX_STATE_BYTES = 256 * 1024; // batas wajar state JSON per user
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_FAILURES = 10; // per email+IP dalam jendela di atas

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id TEXT PRIMARY KEY,
     email TEXT NOT NULL UNIQUE COLLATE NOCASE,
     password_hash TEXT NOT NULL,
     password_salt TEXT NOT NULL,
     iterations INTEGER NOT NULL,
     created_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token_hash TEXT PRIMARY KEY,
     user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
     created_at TEXT NOT NULL,
     expires_at TEXT NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS user_state (
     user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
     state_json TEXT NOT NULL,
     updated_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS login_attempts (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     email TEXT NOT NULL,
     ip TEXT NOT NULL,
     success INTEGER NOT NULL DEFAULT 0,
     attempted_at INTEGER NOT NULL
   )`,
  `CREATE INDEX IF NOT EXISTS idx_login_attempts_key
     ON login_attempts(email, ip, attempted_at)`,
];

let schemaReady = null;
function ensureSchema(db) {
  if (!schemaReady) {
    schemaReady = db.batch(SCHEMA.map((sql) => db.prepare(sql))).then(
      () => true,
      (err) => { schemaReady = null; throw err; }
    );
  }
  return schemaReady;
}

/* ---------- Util ---------- */
function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}
function fail(status, message) {
  return json({ ok: false, error: message }, status);
}
function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}
function randomHex(byteLength) {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(byteLength)));
}
async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return bytesToHex(new Uint8Array(digest));
}
async function hashPassword(password, saltHex, iterations) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: hexToBytes(saltHex), iterations },
    key, 256
  );
  return bytesToHex(new Uint8Array(bits));
}
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}
function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
}
function sessionCookie(token, maxAge) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
function readSessionToken(request) {
  const cookie = request.headers.get("Cookie") || "";
  for (const part of cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return rest.join("=");
  }
  return "";
}
async function readJsonBody(request) {
  const text = await request.text();
  if (!text) return {};
  return JSON.parse(text);
}

/* ---------- Sesi & rate limit ---------- */
async function createSession(db, userId) {
  const token = randomHex(32);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_MAX_AGE * 1000);
  await db.prepare(
    "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)"
  ).bind(await sha256Hex(token), userId, now.toISOString(), expires.toISOString()).run();
  return token;
}
async function currentUser(db, request) {
  const token = readSessionToken(request);
  if (!token) return null;
  const row = await db.prepare(
    `SELECT u.id AS id, u.email AS email, s.expires_at AS expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`
  ).bind(await sha256Hex(token)).first();
  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(await sha256Hex(token)).run();
    return null;
  }
  return { id: row.id, email: row.email };
}
function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}
async function rateLimited(db, email, ip) {
  const since = Date.now() - RATE_WINDOW_MS;
  const row = await db.prepare(
    `SELECT COUNT(*) AS n FROM login_attempts
      WHERE email = ? AND ip = ? AND success = 0 AND attempted_at > ?`
  ).bind(email, ip, since).first();
  return row && row.n >= RATE_MAX_FAILURES;
}
async function recordAttempt(db, email, ip, success) {
  await db.batch([
    db.prepare(
      "INSERT INTO login_attempts (email, ip, success, attempted_at) VALUES (?, ?, ?, ?)"
    ).bind(email, ip, success ? 1 : 0, Date.now()),
    // Bersihkan percobaan lama sekalian agar tabel tidak membengkak.
    db.prepare("DELETE FROM login_attempts WHERE attempted_at < ?")
      .bind(Date.now() - RATE_WINDOW_MS * 4),
  ]);
}

/* ---------- Handler API ---------- */
async function handleApi(request, env, url) {
  const db = env.DB;
  if (!db) return fail(503, "Binding database DB belum terpasang di Pages project.");
  await ensureSchema(db);

  const path = url.pathname;
  const method = request.method;

  if (path === "/api/health" && method === "GET") {
    const row = await db.prepare("SELECT 1 AS ok").first();
    return json({ ok: true, version: VERSION, db: !!(row && row.ok === 1), storage: "cloudflare-d1" });
  }

  if (path === "/api/auth/register" && method === "POST") {
    let body;
    try { body = await readJsonBody(request); } catch { return fail(400, "Body JSON tidak valid."); }
    const email = normalizeEmail(body.email);
    const password = String(body.password || "");
    if (!validEmail(email)) return fail(400, "Alamat email tidak valid.");
    if (password.length < 8) return fail(400, "Password minimal 8 karakter.");
    if (password.length > 200) return fail(400, "Password terlalu panjang.");
    const ip = clientIp(request);
    if (await rateLimited(db, email, ip)) {
      return fail(429, "Terlalu banyak percobaan. Coba lagi dalam 15 menit.");
    }
    const existing = await db.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
    if (existing) {
      await recordAttempt(db, email, ip, false);
      return fail(409, "Email sudah terdaftar. Silakan masuk dengan akun itu.");
    }
    const salt = randomHex(16);
    const hash = await hashPassword(password, salt, PBKDF2_ITERATIONS);
    const userId = crypto.randomUUID();
    await db.prepare(
      `INSERT INTO users (id, email, password_hash, password_salt, iterations, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(userId, email, hash, salt, PBKDF2_ITERATIONS, new Date().toISOString()).run();
    await recordAttempt(db, email, ip, true);
    const token = await createSession(db, userId);
    return json(
      { ok: true, user: { email } },
      201,
      { "Set-Cookie": sessionCookie(token, SESSION_MAX_AGE) }
    );
  }

  if (path === "/api/auth/login" && method === "POST") {
    let body;
    try { body = await readJsonBody(request); } catch { return fail(400, "Body JSON tidak valid."); }
    const email = normalizeEmail(body.email);
    const password = String(body.password || "");
    if (!validEmail(email) || !password) return fail(400, "Isi email dan password dulu.");
    const ip = clientIp(request);
    if (await rateLimited(db, email, ip)) {
      return fail(429, "Terlalu banyak percobaan masuk gagal. Coba lagi dalam 15 menit.");
    }
    const user = await db.prepare(
      "SELECT id, email, password_hash, password_salt, iterations FROM users WHERE email = ?"
    ).bind(email).first();
    // Hash tetap dihitung walau user tidak ada, agar timing tidak membocorkan
    // apakah email terdaftar.
    const candidate = await hashPassword(
      password,
      user ? user.password_salt : "00000000000000000000000000000000",
      user ? user.iterations : PBKDF2_ITERATIONS
    );
    if (!user || !timingSafeEqual(candidate, user.password_hash)) {
      await recordAttempt(db, email, ip, false);
      return fail(401, "Email atau password salah.");
    }
    await recordAttempt(db, email, ip, true);
    const token = await createSession(db, user.id);
    return json(
      { ok: true, user: { email: user.email } },
      200,
      { "Set-Cookie": sessionCookie(token, SESSION_MAX_AGE) }
    );
  }

  if (path === "/api/auth/logout" && method === "POST") {
    const token = readSessionToken(request);
    if (token) {
      await db.prepare("DELETE FROM sessions WHERE token_hash = ?")
        .bind(await sha256Hex(token)).run();
    }
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
  }

  if (path === "/api/me" && method === "GET") {
    const user = await currentUser(db, request);
    if (!user) return fail(401, "Belum masuk.");
    return json({ ok: true, user: { email: user.email } });
  }

  if (path === "/api/state" && method === "GET") {
    const user = await currentUser(db, request);
    if (!user) return fail(401, "Belum masuk.");
    const row = await db.prepare(
      "SELECT state_json, updated_at FROM user_state WHERE user_id = ?"
    ).bind(user.id).first();
    if (!row) return json({ ok: true, state: null, updated_at: null });
    let state = null;
    try { state = JSON.parse(row.state_json); } catch { state = null; }
    return json({ ok: true, state, updated_at: row.updated_at });
  }

  if (path === "/api/state" && method === "PUT") {
    const user = await currentUser(db, request);
    if (!user) return fail(401, "Belum masuk.");
    let body;
    try { body = await readJsonBody(request); } catch { return fail(400, "Body JSON tidak valid."); }
    const state = body && typeof body === "object" && "state" in body ? body.state : body;
    if (!state || typeof state !== "object" || Array.isArray(state)) {
      return fail(400, "State harus berupa objek JSON.");
    }
    // API key Gemini tidak pernah disimpan di database — hanya lokal perangkat.
    const clean = { ...state };
    delete clean.geminiKey;
    const text = JSON.stringify(clean);
    if (new TextEncoder().encode(text).length > MAX_STATE_BYTES) {
      return fail(413, "Data terlalu besar untuk disimpan (maks 256 KB). Export JSON sebagai cadangan.");
    }
    const updatedAt = new Date().toISOString();
    await db.prepare(
      `INSERT INTO user_state (user_id, state_json, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET state_json = excluded.state_json,
                                          updated_at = excluded.updated_at`
    ).bind(user.id, text, updatedAt).run();
    return json({ ok: true, updated_at: updatedAt });
  }

  return fail(404, "Endpoint tidak ditemukan.");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env, url);
      } catch (err) {
        return fail(500, "Server error: " + (err && err.message ? err.message : "tidak diketahui"));
      }
    }
    // Semua selain /api/* adalah aset statis aplikasi.
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not found", { status: 404 });
  },
};
