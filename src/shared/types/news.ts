export interface News {
  id: number;
  header: string;
  summary: string;
  keywords: string | null;
  created_at: string;
  source: string;
  article_url: string | null;
  article_created_date: string | null;
}

export interface CreateNewsRequest {
  header: string;
  summary: string;
  keywords?: string | null;
  source: string;
  article_url?: string | null;
  article_created_date?: string | null;
}

export interface NewsListResponse {
  news: News[];
}

export interface NewsCreateResponse {
  news: News;
}

export interface NewsSource {
  id: number;
  name: string;
  url: string;
  language: string | null;
  created_at: string;
}

export interface UpdateNewsResult {
  success: boolean;
  error?: string;
  stopped?: boolean;
  articlesFound?: number;
  articlesSaved?: number;
}

export interface NewsUpdateProgress {
  message: string;
}

export type NewsUpdateStreamEvent =
  | { type: "progress"; progress: NewsUpdateProgress }
  | { type: "result"; result: UpdateNewsResult };
