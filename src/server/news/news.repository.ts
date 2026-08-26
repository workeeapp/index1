import { pool } from "../database/connection.ts";
import type { News } from "../../shared/types/news.ts";

export interface NewsInsert {
  header: string;
  summary: string;
  keywords: string | null;
  source: string;
  article_url: string | null;
  article_created_date: Date | null;
}

interface NewsRow {
  id: number;
  header: string;
  summary: string;
  keywords: string | null;
  created_at: Date;
  source: string;
  article_url: string | null;
  article_created_date: Date | null;
}

function mapNews(row: NewsRow): News {
  return {
    id: row.id,
    header: row.header,
    summary: row.summary,
    keywords: row.keywords,
    created_at: row.created_at.toISOString(),
    source: row.source,
    article_url: row.article_url,
    article_created_date: row.article_created_date
      ? row.article_created_date.toISOString()
      : null,
  };
}

const NEWS_COLUMNS =
  "id, header, summary, keywords, created_at, source, article_url, article_created_date";

export async function getAllNews(): Promise<News[]> {
  const result = await pool.query<NewsRow>(
    `SELECT ${NEWS_COLUMNS}
     FROM news
     ORDER BY created_at DESC, id DESC`,
  );

  return result.rows.map(mapNews);
}

export async function createNews(input: NewsInsert): Promise<News> {
  const result = await pool.query<NewsRow>(
    `INSERT INTO news (header, summary, keywords, source, article_url, article_created_date)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${NEWS_COLUMNS}`,
    [
      input.header,
      input.summary,
      input.keywords,
      input.source,
      input.article_url,
      input.article_created_date,
    ],
  );

  const row = result.rows[0];
  if (!row) {
    throw new Error("Failed to create news record");
  }

  return mapNews(row);
}

export async function newsExistsByHeader(header: string): Promise<boolean> {
  const result = await pool.query(`SELECT 1 FROM news WHERE header = $1 LIMIT 1`, [header]);
  return (result.rowCount ?? 0) > 0;
}

export async function deleteNewsById(id: number): Promise<boolean> {
  const result = await pool.query(`DELETE FROM news WHERE id = $1`, [id]);
  return (result.rowCount ?? 0) > 0;
}

export async function deleteAllNews(): Promise<number> {
  const result = await pool.query(`DELETE FROM news`);
  return result.rowCount ?? 0;
}
