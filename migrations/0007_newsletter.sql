CREATE TABLE IF NOT EXISTS newsletter_subscribers (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE,
 language TEXT NOT NULL CHECK(language IN ('en','sw')),
 status TEXT NOT NULL CHECK(status IN ('pending','confirmed','unsubscribed')),
 consent_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 confirmed_at TEXT, unsubscribed_at TEXT,
 confirm_hash TEXT UNIQUE, confirm_expires_at TEXT, unsubscribe_hash TEXT UNIQUE
);
CREATE INDEX IF NOT EXISTS newsletter_subscribers_status_idx ON newsletter_subscribers(status,email);
CREATE TABLE IF NOT EXISTS newsletter_campaigns (
 id TEXT PRIMARY KEY, subject TEXT NOT NULL, preheader TEXT NOT NULL,
 body TEXT NOT NULL, language TEXT NOT NULL CHECK(language IN ('en','sw')),
 status TEXT NOT NULL CHECK(status IN ('draft','planned')),
 planned_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
