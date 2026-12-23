/* ============================================================
   2027 Glow-Up & Life OS — Pages Functions (advanced mode) v11
   TANPA LOGIN (pilihan pemilik): buka situs langsung masuk
   aplikasi. Data utama satu state bersama (single-user) di
   Cloudflare D1 binding "DB" (2027-glow-up-life-os-db).
   Catatan keamanan jujur: tanpa login, siapa pun yang punya
   link bisa membaca & mengubah data ini. Jangan bagikan link
   ke orang yang tidak dipercaya.
   localStorage di klien hanya cache offline + antrean sinkron.
   Skema: migrations/0002_single_state.sql (juga dibuat idempoten
   di sini). Tabel akun lama (users/sessions/user_state) tidak
   lagi dipakai dan dibiarkan apa adanya.
   © nadasaurus
   ============================================================ */

const VERSION = 11;
const MAX_STATE_BYTES = 256 * 1024;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS single_state (
     id INTEGER PRIMARY KEY CHECK (id = 1),
     state_json TEXT NOT NULL,
     updated_at TEXT NOT NULL
   )`,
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

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
function fail(status, message) {
  return json({ ok: false, error: message }, status);
}

async function handleApi(request, env, url) {
  const db = env.DB;
  if (!db) return fail(503, "Binding database DB belum terpasang di Pages project.");
  await ensureSchema(db);

  const path = url.pathname;
  const method = request.method;

  if (path === "/api/health" && method === "GET") {
    const row = await db.prepare("SELECT 1 AS ok").first();
    return json({ ok: true, version: VERSION, db: !!(row && row.ok === 1),
                  storage: "cloudflare-d1", auth: false, mode: "single-user-no-login" });
  }

  /* State bersama tanpa autentikasi (single-user). */
  if (path === "/api/state" && method === "GET") {
    const row = await db.prepare(
      "SELECT state_json, updated_at FROM single_state WHERE id = 1"
    ).first();
    if (!row) return json({ ok: true, state: null, updated_at: null });
    let state = null;
    try { state = JSON.parse(row.state_json); } catch { state = null; }
    return json({ ok: true, state, updated_at: row.updated_at });
  }

  if (path === "/api/state" && method === "PUT") {
    let body;
    try { body = JSON.parse(await request.text() || "{}"); }
    catch { return fail(400, "Body JSON tidak valid."); }
    const state = body && typeof body === "object" && "state" in body ? body.state : body;
    if (!state || typeof state !== "object" || Array.isArray(state)) {
      return fail(400, "State harus berupa objek JSON.");
    }
    /* API key Gemini tidak pernah disimpan di database — hanya lokal perangkat. */
    const clean = { ...state };
    delete clean.geminiKey;
    const text = JSON.stringify(clean);
    if (new TextEncoder().encode(text).length > MAX_STATE_BYTES) {
      return fail(413, "Data terlalu besar untuk disimpan (maks 256 KB). Export JSON sebagai cadangan.");
    }
    const updatedAt = new Date().toISOString();
    await db.prepare(
      `INSERT INTO single_state (id, state_json, updated_at) VALUES (1, ?, ?)
       ON CONFLICT(id) DO UPDATE SET state_json = excluded.state_json,
                                      updated_at = excluded.updated_at`
    ).bind(text, updatedAt).run();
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
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not found", { status: 404 });
  },
};
