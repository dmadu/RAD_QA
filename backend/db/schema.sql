-- RAD authoritative DDL (PostgreSQL 16). Idempotent: safe to run twice.
-- Every model change must update this file.

CREATE TABLE IF NOT EXISTS "user" (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL DEFAULT '',
  email           TEXT NOT NULL DEFAULT '',
  role            TEXT NOT NULL DEFAULT 'RAD_USER'
                  CONSTRAINT user_role_check CHECK (role IN ('SUPER_ADMIN', 'RAD_USER')),
  conversation_id TEXT NULL
);

CREATE TABLE IF NOT EXISTS news_source (
  id           SERIAL PRIMARY KEY,
  rss_feed     TEXT NOT NULL CONSTRAINT news_source_rss_feed_key UNIQUE,
  created_by   TEXT NULL REFERENCES "user" (id) ON DELETE SET NULL,
  created_date TIMESTAMPTZ NULL DEFAULT now(),
  updated_by   TEXT NULL REFERENCES "user" (id) ON DELETE SET NULL,
  updated_date TIMESTAMPTZ NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS news (
  id             SERIAL PRIMARY KEY,
  title          TEXT NOT NULL,
  description    TEXT NOT NULL DEFAULT '',
  published_date TIMESTAMPTZ NOT NULL,
  created_date   TIMESTAMPTZ NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS news_title_published_date_key
  ON news (title, published_date);

CREATE TABLE IF NOT EXISTS tools (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  icon         TEXT NOT NULL,
  link         TEXT NOT NULL,
  created_by   TEXT NULL REFERENCES "user" (id) ON DELETE SET NULL,
  created_date TIMESTAMPTZ NULL DEFAULT now(),
  updated_by   TEXT NULL REFERENCES "user" (id) ON DELETE SET NULL,
  updated_date TIMESTAMPTZ NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS knowledge_base (
  id           SERIAL PRIMARY KEY,
  name         TEXT NOT NULL,
  is_chat      BOOLEAN NOT NULL DEFAULT false,
  rss_feed     TEXT NULL,
  created_by   TEXT NULL REFERENCES "user" (id) ON DELETE SET NULL,
  created_date TIMESTAMPTZ NULL DEFAULT now(),
  updated_by   TEXT NULL REFERENCES "user" (id) ON DELETE SET NULL,
  updated_date TIMESTAMPTZ NULL DEFAULT now()
);
