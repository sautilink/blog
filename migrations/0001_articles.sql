CREATE TABLE IF NOT EXISTS articles (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  type TEXT NOT NULL CHECK(type IN ('UPDATE','GUIDE','INFORMATION')),
  art TEXT NOT NULL,
  body_json TEXT NOT NULL CHECK(json_valid(body_json)),
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  published_at TEXT,
  CHECK(status != 'published' OR published_at IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS articles_public_idx ON articles(status, published_at DESC);
