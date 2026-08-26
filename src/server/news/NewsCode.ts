import { config } from "../config.ts";
import { createNews, newsExistsByHeader } from "./news.repository.ts";
import { crawlSourceArticles } from "./newsSourceCrawler.ts";
import { getAllNewsSources } from "./newsSourcesRepository.ts";
import type { NewsUpdateProgress, UpdateNewsResult } from "../../shared/types/news.ts";

export interface FeedArticle {
  title: string;
  summary: string | null;
  url: string | null;
  publishedAt: string | null;
  source: string;
  language: string | null;
}

const OPENAI_TIMEOUT_MS = 60_000;
const HEADER_MAX_LENGTH = 500;
const SUMMARY_MAX_LENGTH = 20_000;
const SOURCE_MAX_LENGTH = 500;
const ARTICLE_URL_MAX_LENGTH = 2_000;

function abortError(): Error {
  const error = new Error("Update stopped");
  error.name = "AbortError";
  return error;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw abortError();
  }
}

function mergeAbortSignals(...signals: AbortSignal[]): AbortSignal {
  const active = signals.filter((signal) => signal);
  if (active.length === 0) {
    return new AbortController().signal;
  }
  if (active.length === 1) {
    return active[0];
  }
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any(active);
  }

  const controller = new AbortController();
  const abort = () => controller.abort();
  for (const signal of active) {
    if (signal.aborted) {
      abort();
      return controller.signal;
    }
    signal.addEventListener("abort", abort, { once: true });
  }
  return controller.signal;
}

function stoppedResult(articlesFound: number, articlesSaved: number): UpdateNewsResult {
  return {
    success: true,
    stopped: true,
    articlesFound,
    articlesSaved,
  };
}

function stripWrappingQuotes(phrase: string): string {
  return phrase
    .replace(/^[\s"'“”„‟‹›«»׳״]+/u, "")
    .replace(/[\s"'“”„‟‹›«»׳״]+$/u, "")
    .trim();
}

const MAX_TOPICS = 12;
const CLASSIFY_BATCH_SIZE = 10;

function parseKeywords(keywords: string | null | undefined): string[] | null {
  if (keywords == null) {
    return null;
  }

  const phrases = keywords
    .split(",")
    .map((phrase) => stripWrappingQuotes(phrase.trim()))
    .filter((phrase) => phrase.length > 0);

  return phrases.length > 0 ? phrases : null;
}

function uniquePhrases(phrases: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const phrase of phrases) {
    const cleaned = stripWrappingQuotes(phrase.replace(/\s+/g, " ").trim());
    if (!cleaned) {
      continue;
    }
    const key = cleaned.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    result.push(cleaned);
  }

  return result;
}

async function openaiJsonObject(
  apiKey: string,
  messages: Array<{ role: "system" | "user"; content: string }>,
  signal?: AbortSignal,
): Promise<Record<string, unknown> | null> {
  throwIfAborted(signal);

  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: mergeAbortSignals(
        ...(signal ? [signal] : []),
        AbortSignal.timeout(OPENAI_TIMEOUT_MS),
      ),
      body: JSON.stringify({
        model: config.openaiModel,
        temperature: 0,
        response_format: { type: "json_object" },
        messages,
      }),
    });
  } catch (error) {
    if (signal?.aborted) {
      throw abortError();
    }
    console.error("OpenAI request failed");
    console.error(error);
    return null;
  }

  throwIfAborted(signal);

  if (response.status === 401 || response.status === 403) {
    throw new Error("OpenAI authentication failed");
  }

  if (!response.ok) {
    console.error(`OpenAI request failed with status ${response.status}`);
    return null;
  }

  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  throwIfAborted(signal);
  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(content);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function interpretSearchTopics(
  rawPhrases: string[],
  apiKey: string,
  signal?: AbortSignal,
): Promise<string[]> {
  const fallback = uniquePhrases(rawPhrases);
  const parsed = await openaiJsonObject(
    apiKey,
    [
      {
        role: "system",
        content: [
          "You extract search topics from a user's news keywords.",
          'Reply with JSON only: {"topics":["topic"]}.',
          "Each string in the input array is one user intent. Keep the user's original language.",
          "If one string names several distinct concepts, split it into separate topics that must later all apply together.",
          "A relation/ties/relationship word is its own topic, and each named entity is its own topic.",
          "Do not split a personal name. A first name plus surname is one topic.",
          "Fix obvious typos, still in the user's language.",
          "Do not invent unrelated topics.",
        ].join(" "),
      },
      {
        role: "user",
        content: JSON.stringify({ keywords: rawPhrases }),
      },
    ],
    signal,
  );

  if (!parsed) {
    return fallback;
  }

  const topics = uniquePhrases(
    Array.isArray(parsed.topics)
      ? parsed.topics.filter((item): item is string => typeof item === "string")
      : [],
  ).slice(0, MAX_TOPICS);

  return topics.length > 0 ? topics : fallback;
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }
  return value.slice(0, maxLength).trimEnd();
}

export type NewsUpdateProgressHandler = (progress: NewsUpdateProgress) => void;

function report(onProgress: NewsUpdateProgressHandler | undefined, message: string): void {
  try {
    onProgress?.({ message });
  } catch {
    // Progress listeners must not break the update.
  }
}

function previewTitle(title: string, maxLength = 72): string {
  const compact = title.replace(/\s+/g, " ").trim();
  if (compact.length <= maxLength) {
    return compact;
  }
  return `${compact.slice(0, maxLength).trimEnd()}…`;
}

function parseHttpUrl(value: string | null): string | null {
  if (!value) {
    return null;
  }

  try {
    const parsed = new URL(value.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return truncate(parsed.toString(), ARTICLE_URL_MAX_LENGTH);
  } catch {
    return null;
  }
}

function isWithinDaysBack(publishedAt: string | null, daysBack: number): boolean {
  const published = parsePublishedDate(publishedAt);
  if (!published) {
    return true;
  }

  const cutoffMs = Date.now() - daysBack * 24 * 60 * 60 * 1000;
  return published.getTime() >= cutoffMs;
}

function parsePublishedDate(value: string | null): Date | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function fetchFeedArticles(
  sourceName: string,
  url: string,
  language: string | null,
  phrases: string[],
  signal?: AbortSignal,
  onProgress?: NewsUpdateProgressHandler,
): Promise<FeedArticle[]> {
  throwIfAborted(signal);
  if (!/^https?:\/\//i.test(url)) {
    report(onProgress, `Skipping ${sourceName} (unsupported URL)`);
    console.warn(`Skipping news source with unsupported URL: ${sourceName}`);
    return [];
  }

  report(onProgress, `Fetching ${sourceName}…`);

  try {
    const articles = await crawlSourceArticles({
      sourceName,
      url,
      language,
      phrases,
      signal,
      onProgress: (message) => report(onProgress, message),
    });
    throwIfAborted(signal);

    report(
      onProgress,
      articles.length === 1
        ? `Found 1 article from ${sourceName}`
        : `Found ${articles.length} articles from ${sourceName}`,
    );

    return articles;
  } catch (error) {
    if (signal?.aborted) {
      throw abortError();
    }
    console.error(`Failed to fetch news source "${sourceName}"`);
    console.error(error);
    report(onProgress, `Could not fetch ${sourceName}`);
    return [];
  }
}

async function classifyArticleBatch(
  articles: FeedArticle[],
  topics: string[],
  apiKey: string,
  signal?: AbortSignal,
): Promise<Set<number>> {
  const parsed = await openaiJsonObject(
    apiKey,
    [
      {
        role: "system",
        content: [
          "You classify news items against search topics by meaning, not exact wording.",
          'Reply with JSON only: {"matches":[id]}.',
          "An item matches only if it is about EVERY topic.",
          "Judge by meaning: synonyms, abbreviations, capitals, demonyms, and political leaders of a place all count for that topic.",
          "A relations/ties topic matches coverage of a relationship, diplomacy, conflict, or talks between parties, even if that word does not appear.",
          "An item that covers only some of the topics is not a match.",
          "Use the numeric id from each item. Return an empty array when none match.",
        ].join(" "),
      },
      {
        role: "user",
        content: JSON.stringify({
          require_all_topics: true,
          topics,
          items: articles.map((article, id) => ({
            id,
            title: article.title,
            summary: article.summary,
            source: article.source,
          })),
        }),
      },
    ],
    signal,
  );

  const matches = new Set<number>();
  if (!parsed || !Array.isArray(parsed.matches)) {
    return matches;
  }

  for (const item of parsed.matches) {
    const id = typeof item === "number" ? item : Number(item);
    if (Number.isInteger(id) && id >= 0 && id < articles.length) {
      matches.add(id);
    }
  }

  return matches;
}

async function saveRelevantArticle(
  article: FeedArticle,
  keywords: string[],
): Promise<boolean> {
  const header = truncate(article.title, HEADER_MAX_LENGTH);
  if (await newsExistsByHeader(header)) {
    return false;
  }

  const summary = truncate(article.summary || header, SUMMARY_MAX_LENGTH);

  await createNews({
    header,
    summary,
    keywords: keywords.join(", "),
    source: truncate(article.source, SOURCE_MAX_LENGTH),
    article_url: parseHttpUrl(article.url),
    article_created_date: parsePublishedDate(article.publishedAt),
  });

  return true;
}

export async function updateNews(
  keywords: string | null | undefined,
  signal?: AbortSignal,
  onProgress?: NewsUpdateProgressHandler,
): Promise<UpdateNewsResult> {
  const keywordPhrases = parseKeywords(keywords);
  if (!keywordPhrases) {
    return {
      success: false,
      error: "Keywords are required",
    };
  }

  report(onProgress, "Starting update…");

  const sources = await getAllNewsSources();
  if (sources.length === 0) {
    report(onProgress, "No news sources configured");
    return {
      success: true,
      articlesFound: 0,
      articlesSaved: 0,
    };
  }

  const apiKey = config.openaiApiKey;
  if (!apiKey) {
    report(onProgress, "OpenAI is not configured");
    return {
      success: false,
      error: "OpenAI is not configured",
    };
  }

  report(onProgress, "Interpreting keywords…");
  let searchTopics = keywordPhrases;
  try {
    searchTopics = await interpretSearchTopics(keywordPhrases, apiKey, signal);
  } catch (error) {
    if (signal?.aborted) {
      report(onProgress, "Update stopped");
      return stoppedResult(0, 0);
    }
    console.error("Keyword interpretation failed");
    console.error(error);
    return {
      success: false,
      error: "Unable to interpret keywords with OpenAI",
    };
  }

  report(onProgress, `Searching for: ${searchTopics.join(" + ")}`);
  report(
    onProgress,
    `Checking articles from the last ${config.newsUpdateDaysBack} ${config.newsUpdateDaysBack === 1 ? "day" : "days"}…`,
  );

  let articlesFound = 0;
  let articlesSaved = 0;

  try {
    sourceLoop: for (const [sourceIndex, source] of sources.entries()) {
      throwIfAborted(signal);
      report(
        onProgress,
        `Checking source ${sourceIndex + 1}/${sources.length}: ${source.name}`,
      );
      const articles = await fetchFeedArticles(
        source.name,
        source.url,
        source.language,
        searchTopics,
        signal,
        onProgress,
      );

      const inWindow = articles.filter((article) =>
        isWithinDaysBack(article.publishedAt, config.newsUpdateDaysBack),
      );
      articlesFound += inWindow.length;

      for (let offset = 0; offset < inWindow.length; offset += CLASSIFY_BATCH_SIZE) {
        throwIfAborted(signal);
        const batch = inWindow.slice(offset, offset + CLASSIFY_BATCH_SIZE);
        report(
          onProgress,
          `Classifying ${batch.length} articles from ${source.name}…`,
        );

        let matchIds: Set<number>;
        try {
          matchIds = await classifyArticleBatch(batch, searchTopics, apiKey, signal);
        } catch (error) {
          if (signal?.aborted) {
            report(onProgress, "Update stopped");
            return stoppedResult(articlesFound, articlesSaved);
          }
          console.error("OpenAI relevance check failed");
          console.error(error);
          return {
            success: false,
            error: "Unable to classify articles with OpenAI",
            articlesFound,
            articlesSaved,
          };
        }

        for (const [index, article] of batch.entries()) {
          const articleLabel = previewTitle(article.title);
          if (!matchIds.has(index)) {
            continue;
          }

          report(onProgress, `Match found (${searchTopics.join(", ")}) · ${articleLabel}`);

          try {
            const saved = await saveRelevantArticle(article, searchTopics);
            if (saved) {
              articlesSaved += 1;
              report(onProgress, `Saved ${articlesSaved} · ${articleLabel}`);
            } else {
              report(onProgress, `Already saved · ${articleLabel}`);
            }
          } catch (error) {
            if (signal?.aborted) {
              report(onProgress, "Update stopped");
              return stoppedResult(articlesFound, articlesSaved);
            }
            console.error("Failed to save relevant news article");
            console.error(error);
            report(onProgress, `Could not save · ${articleLabel}`);
          }

          if (articlesSaved >= config.newsUpdateMaxArticles) {
            report(onProgress, `Reached save limit (${articlesSaved})`);
            break sourceLoop;
          }
        }
      }
    }
  } catch (error) {
    if (signal?.aborted) {
      report(onProgress, "Update stopped");
      return stoppedResult(articlesFound, articlesSaved);
    }
    throw error;
  }

  report(
    onProgress,
    articlesSaved === 1 ? "Finished · saved 1 article" : `Finished · saved ${articlesSaved} articles`,
  );

  return {
    success: true,
    articlesFound,
    articlesSaved,
  };
}
