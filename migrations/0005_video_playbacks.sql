CREATE TABLE IF NOT EXISTS video_playbacks (
 playback_id TEXT PRIMARY KEY,
 slug TEXT NOT NULL,
 day TEXT NOT NULL,
 progress INTEGER NOT NULL DEFAULT 0 CHECK(progress IN (0,25,50,75,100))
);
CREATE INDEX IF NOT EXISTS video_playbacks_day_slug_idx ON video_playbacks(day,slug);
