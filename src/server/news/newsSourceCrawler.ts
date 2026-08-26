import { randomUUID } from "node:crypto";
import { CheerioCrawler, Configuration, LogLevel, log } from "@crawlee/cheerio";
import Parser from "rss-parser";
import type { FeedArticle } from "./NewsCode.ts";
import {
  bodyToText,
  extractArticlePage,
  extractArticlesFromCheerio,
  extractArticlesFromHtml,
  isProbablyXmlFeed,
  looksLikeArticleUrl,
  rssItemText,
} from "./newsFeedParse.ts";
import { phraseUrlSlugs } from "./newsPhraseMatch.ts";

const MAX_ARTICLE_PAGES = 25;
const REQUEST_TIMEOUT_SECS = 15;
const feedParser = new Parser();

log.setLevel(LogLevel.WARNING);

export type SourceCrawlProgress = (message: string) => void;

interface SourceRequestData {
  kind?: "source" | "listing" | "article";
  listingTitle?: string;
}

function abortError(): Error {
  const error = new Error("Update stopped");
  error.name = "AbortError";
  return error;
}

function mergeArticles(into: Map<string, FeedArticle>, article: FeedArticle): void {
  const key = article.url ?? article.title;
  const existing = into.get(key);
  const incomingLength = (article.summary ?? "").length;
  const existingLength = (existing?.summary ?? "").length;
  if (!existing || incomingLength > existingLength) {
    into.set(key, article);
  }
}

async function parseRssFeed(
  xml: string,
  sourceName: string,
  language: string | null,
): Promise<FeedArticle[]> {
  const feed = await feedParser.parseString(xml);
  return (feed.items ?? []).flatMap((item) => {
    const parsed = rssItemText(item);
    if (!parsed.title) {
      return [];
    }
    return [
      {
        title: parsed.title,
        summary: parsed.summary,
        url: item.link?.trim() || null,
        publishedAt: item.isoDate ?? item.pubDate ?? null,
        source: sourceName,
        language,
      },
    ];
  });
}

function extraListingUrls(sourceUrl: string, phrases: string[]): string[] {
  let origin: string;
  let host: string;
  try {
    const parsed = new URL(sourceUrl);
    origin = parsed.origin;
    host = parsed.hostname.replace(/^www\./, "");
  } catch {
    return [];
  }

  const extra = new Set<string>();
  const looksLikeFeed = /rss|atom|\/feed/i.test(sourceUrl);
  if (looksLikeFeed) {
    extra.add(`${origin}/`);
  }

  if (host === "israelhayom.co.il") {
    extra.add(`${origin}/sport`);
    for (const phrase of phrases) {
      for (const slug of phraseUrlSlugs(phrase)) {
        extra.add(`${origin}/tag/${encodeURIComponent(slug)}`);
      }
    }
  }

  if (host === "one.co.il") {
    extra.add(`${origin}/`);
  }

  if (host === "sport1.maariv.co.il") {
    extra.add(`${origin}/israeli-soccer/ligat-haal/`);
  }

  extra.delete(sourceUrl);
  extra.delete(sourceUrl.replace(/\/$/, "") + "/");
  extra.delete(sourceUrl.replace(/\/$/, ""));
  return [...extra].slice(0, 6);
}

function articleRequestsFrom(
  articles: FeedArticle[],
  pageUrl: string,
): Array<{ url: string; userData: SourceRequestData }> {
  const seen = new Set<string>();
  const requests: Array<{ url: string; userData: SourceRequestData }> = [];
  for (const article of articles) {
    if (!article.url || article.url === pageUrl || seen.has(article.url)) {
      continue;
    }
    if (!looksLikeArticleUrl(article.url)) {
      continue;
    }
    seen.add(article.url);
    requests.push({
      url: article.url,
      userData: { kind: "article", listingTitle: article.title },
    });
    if (requests.length >= MAX_ARTICLE_PAGES) {
      break;
    }
  }
  return requests;
}

export async function crawlSourceArticles(options: {
  sourceName: string;
  url: string;
  language: string | null;
  phrases?: string[];
  signal?: AbortSignal;
  onProgress?: SourceCrawlProgress;
}): Promise<FeedArticle[]> {
  const { sourceName, url, language, phrases = [], signal, onProgress } = options;
  if (signal?.aborted) {
    throw abortError();
  }

  const collected = new Map<string, FeedArticle>();
  const crawleeConfig = new Configuration({
    persistStorage: false,
    purgeOnStart: true,
    defaultRequestQueueId: `news-${randomUUID()}`,
    defaultDatasetId: `news-${randomUUID()}`,
    defaultKeyValueStoreId: `news-${randomUUID()}`,
  });

  const crawler = new CheerioCrawler(
    {
      maxConcurrency: 4,
      maxCrawlDepth: 2,
      maxRequestsPerCrawl: 1 + 6 + MAX_ARTICLE_PAGES,
      requestHandlerTimeoutSecs: REQUEST_TIMEOUT_SECS,
      navigationTimeoutSecs: REQUEST_TIMEOUT_SECS,
      respectRobotsTxtFile: false,
      additionalMimeTypes: ["application/rss+xml", "application/atom+xml"],
      async requestHandler({ request, body, $, contentType, addRequests }) {
        if (signal?.aborted) {
          await crawler.stop("Update stopped");
          return;
        }

        const pageUrl = request.loadedUrl || request.url;
        const html = bodyToText(body);
        const userData = request.userData as SourceRequestData;
        const kind = userData.kind ?? "source";

        if (kind === "article") {
          if ($) {
            const article = extractArticlePage(
              $,
              pageUrl,
              sourceName,
              language,
              userData.listingTitle,
            );
            if (article) {
              mergeArticles(collected, article);
            }
          }
          return;
        }

        const mime = contentType?.type ?? "";
        const looksLikeFeed = /rss|atom|xml/i.test(mime) || isProbablyXmlFeed(html);
        let parsedFeed = false;

        if (looksLikeFeed) {
          try {
            const items = await parseRssFeed(html, sourceName, language);
            for (const item of items) {
              mergeArticles(collected, item);
            }
            parsedFeed = items.length > 0;
            const feedArticles = articleRequestsFrom(items, pageUrl);
            if (feedArticles.length > 0) {
              onProgress?.(`Reading ${feedArticles.length} pages from ${sourceName}…`);
              await addRequests(feedArticles);
            }
          } catch (error) {
            console.warn(`RSS parse failed for "${sourceName}", trying HTML listing`);
            console.warn(error);
          }
        }

        if (!parsedFeed) {
          const listing = [
            ...($ ? extractArticlesFromCheerio($, pageUrl, sourceName, language) : []),
            ...extractArticlesFromHtml(html, pageUrl, sourceName, language),
          ];
          for (const article of listing) {
            mergeArticles(collected, article);
          }

          if (listing.length === 0 && $) {
            const pageArticle = extractArticlePage($, pageUrl, sourceName, language);
            if (pageArticle) {
              mergeArticles(collected, pageArticle);
            }
          } else {
            const listingArticles = articleRequestsFrom(listing, pageUrl);
            if (listingArticles.length > 0) {
              onProgress?.(`Reading ${listingArticles.length} pages from ${sourceName}…`);
              await addRequests(listingArticles);
            }
          }
        }

        if (kind === "source") {
          const extras = extraListingUrls(url, phrases).map((listingUrl) => ({
            url: listingUrl,
            userData: { kind: "listing" as const },
          }));
          if (extras.length > 0) {
            await addRequests(extras);
          }
        }
      },
      async failedRequestHandler({ request }, error) {
        console.warn(`Crawlee failed for "${sourceName}": ${request.url}`);
        console.warn(error);
      },
    },
    crawleeConfig,
  );

  const stopOnAbort = () => {
    void crawler.stop("Update stopped");
  };
  signal?.addEventListener("abort", stopOnAbort, { once: true });

  try {
    await crawler.run([
      {
        url,
        userData: { kind: "source" satisfies SourceRequestData["kind"] },
      },
    ]);
  } finally {
    signal?.removeEventListener("abort", stopOnAbort);
    await crawler.teardown();
  }

  if (signal?.aborted) {
    throw abortError();
  }

  return [...collected.values()];
}
