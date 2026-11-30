CREATE TABLE IF NOT EXISTS media_deletions (
 media_key TEXT PRIMARY KEY,
 requested_at TEXT NOT NULL
);
CREATE TRIGGER IF NOT EXISTS prevent_deleted_media_insert
BEFORE INSERT ON articles
WHEN EXISTS(SELECT 1 FROM media_deletions WHERE media_key IN (
 json_extract(NEW.body_json,'$.cover.key'),
 json_extract(NEW.body_json,'$.video.key')
))
BEGIN SELECT RAISE(ABORT,'Media is reserved for deletion or deleted'); END;
CREATE TRIGGER IF NOT EXISTS prevent_deleted_media_update
BEFORE UPDATE OF body_json ON articles
WHEN EXISTS(SELECT 1 FROM media_deletions WHERE media_key IN (
 json_extract(NEW.body_json,'$.cover.key'),
 json_extract(NEW.body_json,'$.video.key')
))
BEGIN SELECT RAISE(ABORT,'Media is reserved for deletion or deleted'); END;
CREATE TRIGGER IF NOT EXISTS prevent_deleted_media_revision
BEFORE INSERT ON article_revisions
WHEN EXISTS(SELECT 1 FROM media_deletions WHERE media_key IN (
 json_extract(NEW.body_json,'$.cover.key'),
 json_extract(NEW.body_json,'$.video.key')
))
BEGIN SELECT RAISE(ABORT,'Media is reserved for deletion or deleted'); END;

CREATE TABLE IF NOT EXISTS removed_builtin_articles (
 slug TEXT PRIMARY KEY,
 removed_at TEXT NOT NULL
);
