INSERT INTO news_sources (source_name, url, language)
SELECT v.source_name, v.url, v.language
FROM (
  VALUES
    ('מעריב – פיד ראשי', 'https://www.maariv.co.il/Rss/RssFeeds.aspx', 'he'),
    ('מעריב – חדשות', 'https://www.maariv.co.il/Rss/RssFeeds.aspx?CategoryID=1', 'he'),
    ('מעריב – חדשות בארץ', 'https://www.maariv.co.il/Rss/RssFeeds.aspx?CategoryID=2', 'he'),
    ('מעריב – חדשות בעולם', 'https://www.maariv.co.il/Rss/RssFeeds.aspx?CategoryID=3', 'he'),
    ('מעריב – פוליטיקה', 'https://www.maariv.co.il/Rss/RssFeeds.aspx?CategoryID=4', 'he'),
    ('מעריב – צבא וביטחון', 'https://www.maariv.co.il/Rss/RssFeeds.aspx?CategoryID=5', 'he'),
    ('מעריב – כלכלה', 'https://www.maariv.co.il/Rss/RssFeeds.aspx?CategoryID=6', 'he'),
    ('מעריב – ספורט', 'https://www.maariv.co.il/Rss/RssFeeds.aspx?CategoryID=7', 'he'),
    ('מעריב – תרבות', 'https://www.maariv.co.il/Rss/RssFeeds.aspx?CategoryID=8', 'he'),
    ('מעריב – דעות', 'https://www.maariv.co.il/Rss/RssFeeds.aspx?CategoryID=9', 'he'),
    ('ספורט1', 'https://sport1.maariv.co.il/feed/', 'he'),
    ('ONE כדורגל', 'https://www.one.co.il/cat/1/rss/', 'he'),
    ('ONE כדורסל', 'https://www.one.co.il/cat/2/rss/', 'he'),
    ('ONE ישראלי', 'https://www.one.co.il/cat/3/rss/', 'he'),
    ('ONE בינלאומי', 'https://www.one.co.il/cat/4/rss/', 'he'),
    ('ONE קטגוריה 5', 'https://www.one.co.il/cat/5/rss/', 'he'),
    ('ספורט 5 חדשות כלליות', 'https://www.sport5.co.il/rss/rssfeed.aspx?feed=0', 'he'),
    ('ספורט 5 כדורגל', 'https://www.sport5.co.il/rss/rssfeed.aspx?feed=1', 'he'),
    ('ספורט 5 כדורסל', 'https://www.sport5.co.il/rss/rssfeed.aspx?feed=2', 'he'),
    ('ספורט 5 ספורט אחר', 'https://www.sport5.co.il/rss/rssfeed.aspx?feed=3', 'he'),
    ('ספורט 5 וידאו', 'https://www.sport5.co.il/rss/rssfeed.aspx?feed=4', 'he'),
    ('ספורט 5 ליגת העל', 'https://www.sport5.co.il/rss/rssfeed.aspx?feed=5', 'he')
) AS v(source_name, url, language)
WHERE NOT EXISTS (
  SELECT 1
  FROM news_sources existing
  WHERE existing.url = v.url
);
