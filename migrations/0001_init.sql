-- 2027 Glow-Up & Life OS — skema D1 awal (v8)
-- Database: 2027-glow-up-life-os-db, binding Pages: DB
-- _worker.js juga menjalankan CREATE TABLE IF NOT EXISTS yang sama
-- secara idempoten, jadi file ini adalah catatan skema resmi +
-- jalur migrasi manual (wrangler d1 migrations apply) bila diperlukan.
-- © nadasaurus

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,   -- PBKDF2-SHA256, hex
  password_salt TEXT NOT NULL,   -- salt acak per user, hex
  iterations INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,   -- SHA-256 dari token sesi (token asli hanya di cookie)
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS user_state (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  state_json TEXT NOT NULL,      -- state aplikasi per user (tanpa Gemini API key)
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL,
  ip TEXT NOT NULL,
  success INTEGER NOT NULL DEFAULT 0,
  attempted_at INTEGER NOT NULL  -- epoch ms, untuk rate limit login/register
);
CREATE INDEX IF NOT EXISTS idx_login_attempts_key
  ON login_attempts(email, ip, attempted_at);
