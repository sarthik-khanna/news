-- Taran Updates database schema (Neon Postgres). Safe to run more than once.

-- People allowed to sign in to /admin and publish.
CREATE TABLE IF NOT EXISTS admins (
  id            serial PRIMARY KEY,
  email         text NOT NULL UNIQUE CHECK (email = lower(email)),
  password_hash text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Stories written in the admin dashboard.
CREATE TABLE IF NOT EXISTS posts (
  id           char(10) PRIMARY KEY,
  lang         text NOT NULL CHECK (lang IN ('en', 'hi', 'pa')),
  category     text NOT NULL,
  title        text NOT NULL,
  summary      text NOT NULL,
  body         text NOT NULL,
  author       text NOT NULL,
  image        text,
  published_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS posts_published_at_idx ON posts (published_at DESC);

-- Allowed sections. Dropped and re-added on every run so a new section
-- (Technology was added later) reaches databases created before it.
ALTER TABLE posts DROP CONSTRAINT IF EXISTS posts_category_check;
ALTER TABLE posts ADD CONSTRAINT posts_category_check
  CHECK (category IN ('news', 'sports', 'entertainment', 'technology', 'digital-play'));

-- Photos uploaded with stories, served at /media/<name>.
CREATE TABLE IF NOT EXISTS media (
  name       text PRIMARY KEY,
  mime       text NOT NULL,
  bytes      bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Hindi and Punjabi text translated from the English originals, so each piece
-- is translated once. Safe to empty: it fills again as pages are read.
CREATE TABLE IF NOT EXISTS translations (
  lang        text NOT NULL CHECK (lang IN ('hi', 'pa')),
  source_hash char(40) NOT NULL,
  text        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (lang, source_hash)
);

-- One-time setup steps already done (e.g. importing the old file store), so
-- re-running `pnpm db:setup` never brings back stories deleted since.
CREATE TABLE IF NOT EXISTS setup_steps (
  step    text PRIMARY KEY,
  done_at timestamptz NOT NULL DEFAULT now()
);
