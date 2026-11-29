CREATE TABLE IF NOT EXISTS staff_accounts (
 id TEXT PRIMARY KEY, name TEXT NOT NULL,
 role TEXT NOT NULL CHECK(role IN ('admin','editor','author','recruiter')),
 credential_hash TEXT NOT NULL UNIQUE, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)), created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS staff_sessions (
 token_hash TEXT PRIMARY KEY, staff_id TEXT NOT NULL, expires_at TEXT NOT NULL, created_at TEXT NOT NULL,
 FOREIGN KEY(staff_id) REFERENCES staff_accounts(id)
);
CREATE INDEX IF NOT EXISTS staff_sessions_staff_idx ON staff_sessions(staff_id);
CREATE INDEX IF NOT EXISTS staff_sessions_expiry_idx ON staff_sessions(expires_at);
CREATE TABLE IF NOT EXISTS studio_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT, actor_id TEXT NOT NULL, actor_name TEXT NOT NULL,
 action TEXT NOT NULL, http_status INTEGER NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS editorial_submissions (
 id TEXT PRIMARY KEY, author_id TEXT NOT NULL, author_name TEXT NOT NULL, title TEXT NOT NULL, description TEXT NOT NULL,
 body TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 created_at TEXT NOT NULL, reviewed_at TEXT, reviewer_id TEXT, draft_slug TEXT
);
CREATE INDEX IF NOT EXISTS editorial_submissions_author_idx ON editorial_submissions(author_id,created_at DESC);
CREATE TABLE IF NOT EXISTS article_daily_views (
 day TEXT NOT NULL, slug TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(day,slug)
);
