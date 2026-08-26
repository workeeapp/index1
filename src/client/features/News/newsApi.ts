import type {
  CreateNewsRequest,
  News,
  NewsCreateResponse,
  NewsListResponse,
  NewsUpdateProgress,
  NewsUpdateStreamEvent,
  UpdateNewsResult,
} from "@shared/types/news";
import { ApiError, apiFetch } from "../../lib/client.ts";

export async function fetchNews(): Promise<News[]> {
  const payload = await apiFetch<NewsListResponse>("/api/news");
  return payload.news;
}

export async function createNews(input: CreateNewsRequest): Promise<News> {
  const payload = await apiFetch<NewsCreateResponse>("/api/news", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return payload.news;
}

export async function deleteNews(id: number): Promise<void> {
  await apiFetch<void>(`/api/news/${id}`, {
    method: "DELETE",
  });
}

export async function deleteAllNews(): Promise<void> {
  await apiFetch<void>("/api/news", {
    method: "DELETE",
  });
}

export async function updateNewsFromKeywords(
  keywords: string,
  signal?: AbortSignal,
  updateId?: string,
  onProgress?: (progress: NewsUpdateProgress) => void,
): Promise<UpdateNewsResult> {
  let response: Response;

  try {
    response = await fetch("/api/news/update", {
      method: "POST",
      credentials: "include",
      signal,
      headers: {
        Accept: "application/x-ndjson, application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ keywords, updateId }),
    });
  } catch (error) {
    if (signal?.aborted || (error instanceof Error && error.name === "AbortError")) {
      throw error instanceof Error ? error : new DOMException("Aborted", "AbortError");
    }
    throw new ApiError(0, "Unable to connect. Check your network and try again.");
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("ndjson") && response.body) {
    return readUpdateStream(response.body, onProgress);
  }

  if (!response.ok) {
    throw new ApiError(
      response.status,
      response.status === 401 ? "Unauthorized" : "Unable to update news. Please try again.",
    );
  }

  return (await response.json()) as UpdateNewsResult;
}

async function readUpdateStream(
  body: ReadableStream<Uint8Array>,
  onProgress?: (progress: NewsUpdateProgress) => void,
): Promise<UpdateNewsResult> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let result: UpdateNewsResult | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      const parsed = parseStreamLine(line);
      if (!parsed) {
        continue;
      }
      if (parsed.type === "progress") {
        onProgress?.(parsed.progress);
      } else {
        result = parsed.result;
      }
    }
  }

  const leftover = parseStreamLine(buffer + decoder.decode());
  if (leftover?.type === "progress") {
    onProgress?.(leftover.progress);
  } else if (leftover?.type === "result") {
    result = leftover.result;
  }

  if (!result) {
    throw new ApiError(0, "Unable to update news. Please try again.");
  }

  return result;
}

function parseStreamLine(line: string): NewsUpdateStreamEvent | null {
  const trimmed = line.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = JSON.parse(trimmed) as NewsUpdateStreamEvent | UpdateNewsResult;
    if ("type" in parsed && parsed.type === "progress") {
      return parsed;
    }
    if ("type" in parsed && parsed.type === "result") {
      return parsed;
    }
    if ("success" in parsed) {
      return { type: "result", result: parsed };
    }
  } catch {
    return null;
  }

  return null;
}

export async function stopNewsUpdate(updateId: string): Promise<void> {
  await apiFetch<{ success: boolean }>("/api/news/update/stop", {
    method: "POST",
    body: JSON.stringify({ updateId }),
  });
}
