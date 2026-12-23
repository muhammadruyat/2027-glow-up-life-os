-- 2027 Glow-Up & Life OS — v9 TANPA LOGIN (pilihan pemilik)
-- Satu state bersama (single-user) di D1; endpoint /api/state
-- tanpa autentikasi. Siapa pun yang punya link bisa mengubah
-- data — catatan ini juga tampil di UI aplikasi.
-- Tabel akun lama (0001) tidak lagi dipakai, dibiarkan apa adanya.
-- © nadasaurus

CREATE TABLE IF NOT EXISTS single_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  state_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
