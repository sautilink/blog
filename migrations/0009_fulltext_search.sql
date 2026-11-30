CREATE VIRTUAL TABLE IF NOT EXISTS newsroom_search USING fts5(
 slug UNINDEXED, title, description, category, tags, body,
 tokenize='unicode61 remove_diacritics 2'
);
CREATE TRIGGER IF NOT EXISTS newsroom_search_insert
AFTER INSERT ON articles WHEN NEW.status='published'
BEGIN
 INSERT INTO newsroom_search(slug,title,description,category,tags,body)
 VALUES(NEW.slug,NEW.title,NEW.description,NEW.category,COALESCE(json_extract(NEW.body_json,'$.tags'),''),COALESCE(json_extract(NEW.body_json,'$.paragraphs'),NEW.body_json));
END;
CREATE TRIGGER IF NOT EXISTS newsroom_search_update
AFTER UPDATE OF slug,title,description,category,body_json,status ON articles
BEGIN
 DELETE FROM newsroom_search WHERE slug=OLD.slug;
 INSERT INTO newsroom_search(slug,title,description,category,tags,body)
 SELECT NEW.slug,NEW.title,NEW.description,NEW.category,COALESCE(json_extract(NEW.body_json,'$.tags'),''),COALESCE(json_extract(NEW.body_json,'$.paragraphs'),NEW.body_json)
 WHERE NEW.status='published';
END;
CREATE TRIGGER IF NOT EXISTS newsroom_search_delete
AFTER DELETE ON articles
BEGIN
 DELETE FROM newsroom_search WHERE slug=OLD.slug;
END;
INSERT INTO newsroom_search(slug,title,description,category,tags,body)
SELECT a.slug,a.title,a.description,a.category,COALESCE(json_extract(a.body_json,'$.tags'),''),COALESCE(json_extract(a.body_json,'$.paragraphs'),a.body_json)
FROM articles a WHERE a.status='published' AND NOT EXISTS(SELECT 1 FROM newsroom_search f WHERE f.slug=a.slug);
