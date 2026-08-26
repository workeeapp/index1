import { useCallback, useEffect, useRef, useState } from "react";
import type { News as NewsItem } from "@shared/types/news";
import { ApiError } from "../../lib/client.ts";
import { deleteAllNews, deleteNews, fetchNews, stopNewsUpdate, updateNewsFromKeywords } from "./newsApi.ts";
import { NewsForm } from "./NewsForm.tsx";
import { NewsKeywords } from "./NewsKeywords.tsx";
import { NewsTable } from "./NewsTable.tsx";
import "./News.css";

export function News() {
  const [items, setItems] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);
  const [keywordFilter, setKeywordFilter] = useState("");
  const [updating, setUpdating] = useState(false);
  const [updateProgress, setUpdateProgress] = useState<string | null>(null);
  const [updateMessage, setUpdateMessage] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  const updateRunRef = useRef<{
    id: string;
    controller: AbortController;
    stopped: boolean;
  } | null>(null);

  const loadNews = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const news = await fetchNews();
      setItems(news);
    } catch (loadError) {
      setError(
        loadError instanceof ApiError && loadError.status === 401
          ? "Unauthorized"
          : "Unable to load news. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadNews();
  }, [loadNews]);

  async function handleCreated(created: NewsItem) {
    setActionError(null);
    try {
      const news = await fetchNews();
      setItems(news);
      setError(null);
    } catch {
      setItems((current) => [created, ...current.filter((item) => item.id !== created.id)]);
    }
  }

  async function handleDelete(item: NewsItem) {
    const confirmed = window.confirm(`Delete “${item.header}”? This cannot be undone.`);
    if (!confirmed) {
      return;
    }

    setActionError(null);
    setDeletingId(item.id);

    try {
      await deleteNews(item.id);
      setItems((current) => current.filter((row) => row.id !== item.id));
    } catch {
      setActionError("Unable to delete the news article. Please try again.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleDeleteAll() {
    const count = items.length;
    const confirmed = window.confirm(
      count === 1
        ? "Delete all news articles (1 row)? This cannot be undone."
        : `Delete all news articles (${count} rows)? This cannot be undone.`,
    );
    if (!confirmed) {
      return;
    }

    setActionError(null);
    setDeletingAll(true);

    try {
      await deleteAllNews();
      setItems([]);
    } catch {
      setActionError("Unable to delete all news articles. Please try again.");
    } finally {
      setDeletingAll(false);
    }
  }

  async function refreshNewsAfterUpdate() {
    const news = await fetchNews();
    setItems(news);
    setError(null);
  }

  function handleStopUpdate() {
    const run = updateRunRef.current;
    if (!run) {
      setUpdating(false);
      return;
    }

    run.stopped = true;
    updateRunRef.current = null;
    setUpdating(false);
    setUpdateProgress(null);
    setUpdateError(null);
    setUpdateMessage("Update stopped.");
    run.controller.abort();
    void stopNewsUpdate(run.id).catch(() => {
      // The local abort already cancelled the browser request.
    });
    void refreshNewsAfterUpdate().catch(() => {
      // Keep the stopped message even if the table refresh fails.
    });
  }

  async function handleUpdateNews() {
    const abortController = new AbortController();
    const updateId = crypto.randomUUID();
    const run = { id: updateId, controller: abortController, stopped: false };
    updateRunRef.current = run;
    setUpdateMessage(null);
    setUpdateError(null);
    setUpdateProgress("Starting update…");
    setUpdating(true);

    try {
      const result = await updateNewsFromKeywords(
        keywordFilter,
        abortController.signal,
        updateId,
        (progress) => {
          if (!run.stopped) {
            setUpdateProgress(progress.message);
          }
        },
      );
      if (run.stopped) {
        return;
      }
      if (!result.success) {
        setUpdateError(result.error ?? "Unable to update news. Please try again.");
        return;
      }

      const saved = result.articlesSaved ?? 0;
      if (result.stopped) {
        setUpdateMessage(
          saved > 0
            ? `Update stopped. Saved ${saved} relevant ${saved === 1 ? "article" : "articles"}.`
            : "Update stopped.",
        );
      } else {
        setUpdateMessage(
          saved === 1 ? "Saved 1 relevant article." : `Saved ${saved} relevant articles.`,
        );
      }
    } catch (updateLoadError) {
      if (run.stopped || abortController.signal.aborted) {
        return;
      }

      setUpdateError(
        updateLoadError instanceof ApiError
          ? updateLoadError.message
          : "Unable to update news. Please try again.",
      );
    } finally {
      if (updateRunRef.current === run) {
        updateRunRef.current = null;
      }
      if (!run.stopped) {
        setUpdating(false);
        setUpdateProgress(null);
        try {
          await refreshNewsAfterUpdate();
        } catch {
          // Keep the rows already on screen if the reload fails.
        }
      }
    }
  }

  return (
    <div className="news-feature">
      <section className="news-card" aria-labelledby="news-heading" aria-busy={loading}>
        <h2 id="news-heading">News</h2>

        {loading ? (
          <p className="news-status">Loading news...</p>
        ) : error ? (
          <div className="news-status news-status--error" role="alert">
            <p>{error}</p>
            <button type="button" className="button button--ghost" onClick={() => void loadNews()}>
              Try again
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="news-empty">
            <p>No news articles yet.</p>
            <p>Create your first news article using the form below.</p>
          </div>
        ) : (
          <>
            {actionError ? (
              <p className="form-error news-action-error" role="alert">
                {actionError}
              </p>
            ) : null}
            <NewsTable
              items={items}
              deletingId={deletingId}
              deletingAll={deletingAll}
              onDelete={(item) => void handleDelete(item)}
              onDeleteAll={() => {
                void handleDeleteAll();
              }}
            />
          </>
        )}
      </section>

      <NewsKeywords
        value={keywordFilter}
        onChange={setKeywordFilter}
        updating={updating}
        progress={updateProgress}
        message={updateMessage}
        error={updateError}
        onUpdate={() => {
          if (updating) {
            handleStopUpdate();
            return;
          }
          void handleUpdateNews();
        }}
      />

      <NewsForm onCreated={handleCreated} />
    </div>
  );
}
