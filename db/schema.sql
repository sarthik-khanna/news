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

-- Search and share text the admin wrote for one edition of a story, in place
-- of the automatic headline and summary. A missing row or a null field means
-- automatic. Goes with its story.
CREATE TABLE IF NOT EXISTS post_meta (
  post_id     char(10) NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  lang        text NOT NULL CHECK (lang IN ('en', 'hi', 'pa')),
  title       text,
  description text,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (post_id, lang)
);

-- Photos uploaded with stories, served at /media/<name>.
CREATE TABLE IF NOT EXISTS media (
  name       text PRIMARY KEY,
  mime       text NOT NULL,
  bytes      bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Story text translated into another edition's language, keyed by a hash of
-- the original, so each piece is translated once. Safe to empty: it fills
-- again as pages are read.
CREATE TABLE IF NOT EXISTS translations (
  lang        text NOT NULL,
  source_hash char(40) NOT NULL,
  text        text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (lang, source_hash)
);
-- English joined later (for Hindi and Punjabi posts), so the check is re-made
-- on every run, as for posts above.
ALTER TABLE translations DROP CONSTRAINT IF EXISTS translations_lang_check;
ALTER TABLE translations ADD CONSTRAINT translations_lang_check CHECK (lang IN ('en', 'hi', 'pa'));

-- One-time setup steps already done (e.g. importing the old file store), so
-- re-running `pnpm db:setup` never brings back stories deleted since.
CREATE TABLE IF NOT EXISTS setup_steps (
  step    text PRIMARY KEY,
  done_at timestamptz NOT NULL DEFAULT now()
);
