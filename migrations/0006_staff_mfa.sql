CREATE TABLE IF NOT EXISTS staff_mfa (
 staff_id TEXT PRIMARY KEY,
 secret_box TEXT NOT NULL,
 last_step INTEGER NOT NULL DEFAULT -1,
 recovery_json TEXT NOT NULL CHECK(json_valid(recovery_json)),
 attempt_bucket INTEGER NOT NULL DEFAULT 0,
 attempts INTEGER NOT NULL DEFAULT 0,
 enabled_at TEXT NOT NULL,
 FOREIGN KEY(staff_id) REFERENCES staff_accounts(id)
);
