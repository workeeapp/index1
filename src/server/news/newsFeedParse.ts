import type { CheerioAPI } from "cheerio";
import type { FeedArticle } from "./NewsCode.ts";
import { decodeHtmlEntities } from "./newsPhraseMatch.ts";

const ARTICLE_HREF =
  /(?:article|item|video|story)\/\d+|articles\.aspx|[?&]docID=\d+|\/Article\/\d+/i;

const MIN_TITLE_LENGTH = 20;

function cleanText(value: string): string {
  return decodeHtmlEntities(value)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function resolveHttpUrl(href: string, baseUrl: string): string | null {
  try {
    const url = new URL(href, baseUrl);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}

export function looksLikeArticleUrl(href: string): boolean {
  return ARTICLE_HREF.test(href);
}

function parseDateFromTitle(title: string): string | null {
  const match = title.match(/(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})\s*$/);
  if (!match) {
    return null;
  }

  const day = Number(match[1]);
  const month = Number(match[2]);
  let year = Number(match[3]);
  if (year < 100) {
    year += 2000;
  }

  const parsed = new Date(Date.UTC(year, month - 1, day));
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function readAttr(attrs: string, name: string): string | null {
  const match = attrs.match(new RegExp(`\\b${name}\\s*=\\s*(["'])([\\s\\S]*?)\\1`, "i"));
  return match ? match[2] : null;
}

export function isProbablyXmlFeed(body: string): boolean {
  const head = body.slice(0, 2500).trim();
  return /^<\?xml/i.test(head) || /<(rss|feed|rdf:RDF)\b/i.test(head);
}

function pushArticle(
  articles: FeedArticle[],
  seen: Set<string>,
  article: FeedArticle,
): void {
  const key = article.url ?? article.title;
  if (!article.title || article.title.length < MIN_TITLE_LENGTH || seen.has(key)) {
    return;
  }
  seen.add(key);
  articles.push(article);
}

export function extractArticlesFromHtml(
  html: string,
  pageUrl: string,
  sourceName: string,
  language: string | null,
): FeedArticle[] {
  const seen = new Set<string>();
  const articles: FeedArticle[] = [];
  const anchorPattern = /<a\b([^>]*?)>([\s\S]*?)<\/a>/gi;

  for (const match of html.matchAll(anchorPattern)) {
    const attrs = match[1] ?? "";
    const inner = match[2] ?? "";
    const href = readAttr(attrs, "href")?.trim();
    if (!href || !looksLikeArticleUrl(href)) {
      continue;
    }

    const url = resolveHttpUrl(href, pageUrl);
    if (!url) {
      continue;
    }

    let title = cleanText(inner);
    if (title.length < MIN_TITLE_LENGTH) {
      const titled = readAttr(attrs, "title");
      title = titled ? cleanText(titled) : "";
    }

    pushArticle(articles, seen, {
      title,
      summary: title,
      url,
      publishedAt: parseDateFromTitle(title),
      source: sourceName,
      language,
    });
  }

  return articles;
}

export function extractArticlesFromCheerio(
  $: CheerioAPI,
  pageUrl: string,
  sourceName: string,
  language: string | null,
): FeedArticle[] {
  const seen = new Set<string>();
  const articles: FeedArticle[] = [];

  $("a[href]").each((_, element) => {
    const href = $(element).attr("href")?.trim();
    if (!href || !looksLikeArticleUrl(href)) {
      return;
    }

    const url = resolveHttpUrl(href, pageUrl);
    if (!url) {
      return;
    }

    let title = cleanText($(element).text());
    if (title.length < MIN_TITLE_LENGTH) {
      title = cleanText($(element).attr("title") ?? "");
    }
    if (title.length < MIN_TITLE_LENGTH) {
      const heading = cleanText($(element).closest("h1, h2, h3, h4").first().text());
      if (heading.length >= MIN_TITLE_LENGTH && heading.length <= 180) {
        title = heading;
      }
    }
    if (title.length > 220) {
      return;
    }

    pushArticle(articles, seen, {
      title,
      summary: title,
      url,
      publishedAt: parseDateFromTitle(title),
      source: sourceName,
      language,
    });
  });

  return articles;
}

export function extractArticlePage(
  $: CheerioAPI,
  pageUrl: string,
  sourceName: string,
  language: string | null,
  listingTitle?: string,
): FeedArticle | null {
  const ogTitle = $("meta[property='og:title']").attr("content");
  const twitterTitle = $("meta[name='twitter:title']").attr("content");
  const h1 = $("h1").first().text();
  const documentTitle = $("title").first().text();
  const title = cleanText(ogTitle || twitterTitle || h1 || listingTitle || documentTitle);
  if (title.length < MIN_TITLE_LENGTH) {
    return null;
  }

  const ogDescription = $("meta[property='og:description']").attr("content");
  const metaDescription = $("meta[name='description']").attr("content");
  const paragraphs = $("article p, .article p, .post-content p, .entry-content p, p")
    .slice(0, 12)
    .map((_, element) => cleanText($(element).text()))
    .get()
    .filter((text) => text.length > 40)
    .join(" ");
  const summary = cleanText(ogDescription || metaDescription || paragraphs || title);
  const published =
    $("meta[property='article:published_time']").attr("content") ||
    $("time[datetime]").attr("datetime") ||
    parseDateFromTitle(title);

  return {
    title,
    summary: summary || title,
    url: pageUrl,
    publishedAt: published ?? null,
    source: sourceName,
    language,
  };
}

export function rssItemText(item: {
  title?: string;
  contentSnippet?: string;
  content?: string;
  summary?: string;
}): { title: string; summary: string | null } {
  const title = cleanText(item.title ?? "");
  const summary = cleanText(
    [item.contentSnippet, item.content, item.summary].filter(Boolean).join(" "),
  );
  return {
    title,
    summary: summary || null,
  };
}

export function bodyToText(body: unknown): string {
  if (typeof body === "string") {
    return body;
  }
  if (Buffer.isBuffer(body)) {
    return body.toString("utf8");
  }
  return String(body ?? "");
}
