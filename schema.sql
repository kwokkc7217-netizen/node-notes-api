-- Reference schema (server.js runs CREATE TABLE IF NOT EXISTS on startup,
-- so no need to run this file by hand; teaching only)
CREATE TABLE notes (
  id         SERIAL PRIMARY KEY,
  text       VARCHAR(500) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
