-- Make source required and unique.
-- This migration only changes schema. It does not insert news rows.

ALTER TABLE news
  ALTER COLUMN source SET NOT NULL;

ALTER TABLE news
  ADD CONSTRAINT news_source_key UNIQUE (source);
