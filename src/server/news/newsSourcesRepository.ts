import { pool } from "../database/connection.ts";
import type { NewsSource } from "../../shared/types/news.ts";

interface NewsSourceRow {
  id: number;
  source_name: string;
  url: string;
  language: string | null;
  created_at: Date;
}

export async function getAllNewsSources(): Promise<NewsSource[]> {
  const result = await pool.query<NewsSourceRow>(
    `SELECT id, source_name, url, language, created_at
     FROM news_sources
     ORDER BY id ASC`,
  );

  return result.rows.map((row) => ({
    id: row.id,
    name: row.source_name,
    url: row.url,
    language: row.language,
    created_at: row.created_at.toISOString(),
  }));
}
