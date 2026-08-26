interface NewsKeywordsProps {
  value: string;
  onChange: (value: string) => void;
  updating: boolean;
  progress: string | null;
  message: string | null;
  error: string | null;
  onUpdate: () => void;
}

export function NewsKeywords({
  value,
  onChange,
  updating,
  progress,
  message,
  error,
  onUpdate,
}: NewsKeywordsProps) {
  return (
    <section className="news-card" aria-labelledby="news-keywords-heading">
      <h3 id="news-keywords-heading">Keywords</h3>
      <div className="news-keywords">
        <div className="field">
          <label htmlFor="news-keywords-filter">Keywords</label>
          <input
            id="news-keywords-filter"
            name="keywords"
            type="text"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder="יאיר נתניהו, שרה נתניהו"
            autoComplete="off"
            disabled={updating}
          />
        </div>

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        {message ? (
          <p className="form-success" role="status">
            {message}
          </p>
        ) : null}

        <div className="news-form__actions news-update-actions">
          {updating ? (
            <p className="news-update-progress" role="status" aria-live="polite">
              <span className="spinner" aria-hidden="true" />
              <span className="news-update-progress__text">{progress ?? "Starting update…"}</span>
            </p>
          ) : null}
          <button
            className={updating ? "button button--danger" : "button button--primary"}
            type="button"
            onClick={onUpdate}
            aria-label={updating ? "Stop news update" : "Update news"}
          >
            {updating ? "Stop" : "Update News"}
          </button>
        </div>
      </div>
    </section>
  );
}
