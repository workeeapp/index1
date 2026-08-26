ALTER TABLE news_sources
  ADD COLUMN IF NOT EXISTS language VARCHAR(10);

ALTER TABLE news_sources
  ALTER COLUMN user_id DROP NOT NULL;

INSERT INTO news_sources (source_name, url, language)
VALUES
  ('Ynet כלכלה', 'https://www.ynet.co.il/Integration/StoryRss6.xml', 'he'),
  ('גלובס', 'https://www.globes.co.il/webservice/rss/rssfeeder.asmx/FeederNode?iID=585', 'he'),
  ('כלכליסט', 'https://www.calcalist.co.il/integration/StoryRss8.xml', 'he'),
  ('גיקטיים', 'https://www.geektime.co.il/feed/', 'he'),
  ('גאדג''טי', 'https://www.gadgety.co.il/feed/', 'he'),
  ('ICE', 'https://www.ice.co.il/rss', 'he'),
  ('בחדרי חרדים', 'https://www.bhol.co.il/rss', 'he'),
  ('רוטר', 'https://rotter.net/rss/rotternews.xml', 'he');
