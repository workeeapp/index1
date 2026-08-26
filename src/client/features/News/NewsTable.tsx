import type { News } from "@shared/types/news";
import { formatNewsDate, isHttpUrl } from "./format.ts";
import { NewsTextCell } from "./NewsTextCell.tsx";

interface NewsTableProps {
  items: News[];
  deletingId: number | null;
  deletingAll: boolean;
  onDelete: (item: News) => void;
  onDeleteAll: () => void;
}

const HEADER_PREVIEW_LENGTH = 220;
const SUMMARY_PREVIEW_LENGTH = 72;
const KEYWORDS_PREVIEW_LENGTH = 28;
const SOURCE_PREVIEW_LENGTH = 24;

export function NewsTable({ items, deletingId, deletingAll, onDelete, onDeleteAll }: NewsTableProps) {
  const busy = deletingId !== null || deletingAll;

  return (
    <div className="news-table-panel">
      <div className="news-table-toolbar">
        <button
          type="button"
          className="button button--danger"
          onClick={onDeleteAll}
          disabled={busy}
        >
          {deletingAll ? "Deleting..." : "Delete all"}
        </button>
      </div>
      <div className="news-table-wrap">
        <table className="news-table">
        <colgroup>
          <col className="news-table__col-header" />
          <col className="news-table__col-summary" />
          <col className="news-table__col-keywords" />
          <col className="news-table__col-date" />
          <col className="news-table__col-source" />
          <col className="news-table__col-link" />
          <col className="news-table__col-actions" />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Header</th>
            <th scope="col">Summary</th>
            <th scope="col">Keywords</th>
            <th scope="col">Created</th>
            <th scope="col">Source</th>
            <th scope="col">Article</th>
            <th scope="col">
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const deleting = deletingId === item.id;
            const articleUrl = isHttpUrl(item.article_url) ? item.article_url : null;

            return (
              <tr key={item.id}>
                <NewsTextCell
                  className="news-table__header"
                  label="Header"
                  value={item.header}
                  maxLength={HEADER_PREVIEW_LENGTH}
                />
                <NewsTextCell
                  className="news-table__summary"
                  label="Summary"
                  value={item.summary}
                  maxLength={SUMMARY_PREVIEW_LENGTH}
                />
                <NewsTextCell
                  className="news-table__keywords"
                  label="Keywords"
                  value={item.keywords}
                  maxLength={KEYWORDS_PREVIEW_LENGTH}
                />
                <NewsTextCell
                  className="news-table__date"
                  label="Created"
                  value={formatNewsDate(item.created_at)}
                />
                <NewsTextCell
                  className="news-table__source"
                  label="Source"
                  value={item.source}
                  maxLength={SOURCE_PREVIEW_LENGTH}
                />
                <NewsTextCell
                  className="news-table__link"
                  label="Article"
                  value={articleUrl}
                  display={articleUrl ? "Open" : "—"}
                  href={articleUrl ?? undefined}
                />
                <td className="news-table__actions">
                  <button
                    type="button"
                    className="news-table__icon-button"
                    onClick={() => onDelete(item)}
                    disabled={busy}
                    aria-label={`Delete news article ${item.header}`}
                  >
                    {deleting ? (
                      <span className="spinner" aria-hidden="true" />
                    ) : (
                      <span aria-hidden="true">×</span>
                    )}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
        </table>
      </div>
    </div>
  );
}
