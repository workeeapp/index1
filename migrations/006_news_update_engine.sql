-- Align news_sources with Update News and allow multiple articles per source.
ALTER TABLE news_sources
  ALTER COLUMN url TYPE TEXT;

ALTER TABLE news_sources
  ALTER COLUMN url SET NOT NULL;

ALTER TABLE news_sources
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE news DROP CONSTRAINT IF EXISTS news_source_key;
