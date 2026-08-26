import { z } from "zod";
import { AppError } from "../errors.ts";
import { createNews as insertNews, deleteAllNews, deleteNewsById, getAllNews } from "./news.repository.ts";
import { updateNews, type NewsUpdateProgressHandler } from "./NewsCode.ts";
import type { News, UpdateNewsResult } from "../../shared/types/news.ts";

const SUMMARY_MAX_LENGTH = 20_000;
const KEYWORDS_MAX_LENGTH = 2_000;
const ARTICLE_URL_MAX_LENGTH = 2_000;

function optionalText(maxLength: number, fieldLabel: string) {
  return z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value == null) {
        return null;
      }
      const trimmed = value.trim();
      return trimmed === "" ? null : trimmed;
    })
    .refine((value) => value === null || value.length <= maxLength, {
      message: `${fieldLabel} must be ${maxLength} characters or fewer.`,
    });
}

const articleCreatedDateSchema = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value, ctx) => {
    if (value == null || value.trim() === "") {
      return null;
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Enter a valid date and time.",
      });
      return z.NEVER;
    }

    return parsed;
  });

const articleUrlSchema = optionalText(ARTICLE_URL_MAX_LENGTH, "Article URL").refine(
  (value) => {
    if (value === null) {
      return true;
    }
    try {
      const parsed = new URL(value);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
      return false;
    }
  },
  { message: "Enter a valid article URL." },
);

const createNewsSchema = z.object({
  header: z
    .string({ required_error: "Header is required.", invalid_type_error: "Header is required." })
    .trim()
    .min(1, "Header is required.")
    .max(500, "Header must be 500 characters or fewer."),
  summary: z
    .string({ required_error: "Summary is required.", invalid_type_error: "Summary is required." })
    .trim()
    .min(1, "Summary is required.")
    .max(SUMMARY_MAX_LENGTH, `Summary must be ${SUMMARY_MAX_LENGTH} characters or fewer.`),
  keywords: optionalText(KEYWORDS_MAX_LENGTH, "Keywords"),
  source: z
    .string({ required_error: "Source is required.", invalid_type_error: "Source is required." })
    .trim()
    .min(1, "Source is required.")
    .max(500, "Source must be 500 characters or fewer."),
  article_url: articleUrlSchema,
  article_created_date: articleCreatedDateSchema,
});

export async function listNews(): Promise<News[]> {
  return getAllNews();
}

export async function createNewsArticle(input: unknown): Promise<News> {
  const parsed = createNewsSchema.safeParse(input);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid news data.";
    throw new AppError(400, message);
  }

  try {
    return await insertNews({
      header: parsed.data.header,
      summary: parsed.data.summary,
      keywords: parsed.data.keywords,
      source: parsed.data.source,
      article_url: parsed.data.article_url,
      article_created_date: parsed.data.article_created_date,
    });
  } catch (error) {
    if (isUniqueSourceViolation(error)) {
      throw new AppError(409, "A news article with this source already exists.");
    }
    throw error;
  }
}

function isUniqueSourceViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return false;
  }

  const code = String((error as { code?: unknown }).code);
  const constraint = String((error as { constraint?: unknown }).constraint ?? "");
  return code === "23505" && (constraint === "news_source_key" || constraint.includes("source"));
}

const newsIdSchema = z.coerce.number().int().positive();

export async function deleteNewsArticle(id: unknown): Promise<void> {
  const parsed = newsIdSchema.safeParse(id);
  if (!parsed.success) {
    throw new AppError(400, "Invalid news article id.");
  }

  const deleted = await deleteNewsById(parsed.data);
  if (!deleted) {
    throw new AppError(404, "News article not found.");
  }
}

export async function deleteAllNewsArticles(): Promise<number> {
  return deleteAllNews();
}

export async function runNewsUpdate(
  keywords: unknown,
  signal?: AbortSignal,
  onProgress?: NewsUpdateProgressHandler,
): Promise<UpdateNewsResult> {
  if (keywords !== null && keywords !== undefined && typeof keywords !== "string") {
    return {
      success: false,
      error: "Keywords are required",
    };
  }

  return updateNews(keywords, signal, onProgress);
}
