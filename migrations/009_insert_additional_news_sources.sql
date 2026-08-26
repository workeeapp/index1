INSERT INTO news_sources (source_name, url, language)
SELECT v.source_name, v.url, v.language
FROM (
  VALUES
    ('הארץ (לא רשמי)', 'https://rss.walla.co.il/feed/105', 'he'),
    ('הארץ (לא רשמי) 2', 'https://rss.walla.co.il/feed/106', 'he'),
    ('Ynet חדשות', 'https://www.ynet.co.il/Integration/StoryRss2.xml', 'he'),
    ('Ynet מבזקים', 'https://www.ynet.co.il/Integration/StoryRss1854.xml', 'he'),
    ('Ynet News', 'https://www.ynet.co.il/Integration/StoryRss3082.xml', 'he'),
    ('וואלה! ראשי', 'https://rss.walla.co.il/feed/1?type=main', 'he'),
    ('וואלה! חדשות בעולם', 'https://rss.walla.co.il/feed/2', 'he'),
    ('וואלה! כסף', 'https://rss.walla.co.il/feed/3', 'he'),
    ('וואלה! חדשות', 'https://rss.walla.co.il/feed/6', 'he'),
    ('כלכליסט ראשי', 'https://z.calcalist.co.il/mvc/long/2018//OrgRSS.xml', 'he'),
    ('ישראל היום', 'https://www.israelhayom.co.il/rss.xml', 'he'),
    ('ערוץ 7', 'https://www.inn.co.il/Rss.aspx', 'he'),
    ('TheMarker', 'https://www.themarker.com/rss', 'he'),
    ('Bizportal', 'https://www.bizportal.co.il/rss/allnews', 'he'),
    ('N12', 'https://www.mako.co.il/rss/news.xml', 'he'),
    ('חדשות 13', 'https://13news.co.il/feed/', 'he')
) AS v(source_name, url, language)
WHERE NOT EXISTS (
  SELECT 1
  FROM news_sources existing
  WHERE existing.url = v.url
);
