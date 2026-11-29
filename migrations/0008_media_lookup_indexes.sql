CREATE INDEX IF NOT EXISTS articles_public_cover_idx
ON articles(json_extract(body_json,'$.cover.key'),published_at)
WHERE status='published';
CREATE INDEX IF NOT EXISTS articles_public_video_idx
ON articles(json_extract(body_json,'$.video.key'),published_at)
WHERE status='published';
