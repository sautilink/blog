CREATE TABLE IF NOT EXISTS jobs (
 slug TEXT PRIMARY KEY,
 title TEXT NOT NULL,
 location TEXT NOT NULL,
 department TEXT NOT NULL,
 description TEXT NOT NULL,
 apply_url TEXT NOT NULL,
 employment_type TEXT NOT NULL CHECK(employment_type IN ('Full-time','Part-time','Contract','Internship','Temporary')),
 closes_at TEXT,
 status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','open','closed')),
 created_at TEXT NOT NULL,
 updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS jobs_public_idx ON jobs(status,closes_at,updated_at DESC);
