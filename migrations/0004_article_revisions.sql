CREATE TABLE IF NOT EXISTS article_revisions (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 slug TEXT NOT NULL, title TEXT NOT NULL,
 description TEXT NOT NULL, category TEXT NOT NULL,
 type TEXT NOT NULL, art TEXT NOT NULL,
 body_json TEXT NOT NULL CHECK(json_valid(body_json)),
 saved_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS article_revisions_slug_idx ON article_revisions(slug,id DESC);
CREATE TRIGGER IF NOT EXISTS article_revision_before_edit
BEFORE UPDATE OF title,description,category,type,art,body_json ON articles
FOR EACH ROW WHEN OLD.title IS NOT NEW.title OR OLD.description IS NOT NEW.description OR OLD.category IS NOT NEW.category OR OLD.type IS NOT NEW.type OR OLD.art IS NOT NEW.art OR OLD.body_json IS NOT NEW.body_json
BEGIN
 INSERT INTO article_revisions(slug,title,description,category,type,art,body_json,saved_at)
 VALUES(OLD.slug,OLD.title,OLD.description,OLD.category,OLD.type,OLD.art,OLD.body_json,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
END;
