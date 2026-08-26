UPDATE news_sources
SET source_name = 'ONE',
    url = 'https://www.one.co.il/rss/'
WHERE url = 'https://www.one.co.il/cat/1/rss/';

DELETE FROM news_sources
WHERE url IN (
  'https://www.one.co.il/cat/2/rss/',
  'https://www.one.co.il/cat/3/rss/',
  'https://www.one.co.il/cat/4/rss/',
  'https://www.one.co.il/cat/5/rss/'
);

UPDATE news_sources
SET source_name = 'ספורט 5',
    url = 'https://www.sport5.co.il/'
WHERE url = 'https://www.sport5.co.il/rss/rssfeed.aspx?feed=0';

DELETE FROM news_sources
WHERE url LIKE 'https://www.sport5.co.il/rss/rssfeed.aspx?feed=%';

INSERT INTO news_sources (source_name, url, language)
SELECT v.source_name, v.url, v.language
FROM (
  VALUES
    ('ישראל היום ספורט', 'https://www.israelhayom.co.il/sport', 'he')
) AS v(source_name, url, language)
WHERE NOT EXISTS (
  SELECT 1
  FROM news_sources existing
  WHERE existing.url = v.url
);
