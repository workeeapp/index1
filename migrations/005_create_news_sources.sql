-- NewsSources stores named sources owned by a user.
-- PostgreSQL folds unquoted identifiers to lowercase, so the table is stored as "news_sources".
CREATE TABLE IF NOT EXISTS news_sources (
  id SERIAL PRIMARY KEY,
  source_name VARCHAR(500) NOT NULL,
  url VARCHAR(2000),
  user_id INTEGER NOT NULL REFERENCES users (id)
);

CREATE INDEX IF NOT EXISTS idx_news_sources_user_id ON news_sources (user_id);
