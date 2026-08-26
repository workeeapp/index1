import { useState, type FormEvent } from "react";
import type { News } from "@shared/types/news";
import { ApiError } from "../../lib/client.ts";
import { createNews } from "./newsApi.ts";

interface NewsFormValues {
  header: string;
  summary: string;
  keywords: string;
  source: string;
  article_url: string;
  article_created_date: string;
}

type FieldName = keyof NewsFormValues;

const EMPTY_FORM: NewsFormValues = {
  header: "",
  summary: "",
  keywords: "",
  source: "",
  article_url: "",
  article_created_date: "",
};

function validateForm(values: NewsFormValues): Partial<Record<FieldName, string>> {
  const errors: Partial<Record<FieldName, string>> = {};
  const header = values.header.trim();
  const summary = values.summary.trim();

  if (!header) {
    errors.header = "Header is required.";
  } else if (header.length > 500) {
    errors.header = "Header must be 500 characters or fewer.";
  }

  if (!summary) {
    errors.summary = "Summary is required.";
  }

  const source = values.source.trim();
  if (!source) {
    errors.source = "Source is required.";
  } else if (source.length > 500) {
    errors.source = "Source must be 500 characters or fewer.";
  }

  const articleUrl = values.article_url.trim();
  if (articleUrl) {
    if (articleUrl.length > 2000) {
      errors.article_url = "Article URL must be 2000 characters or fewer.";
    } else {
      try {
        const parsed = new URL(articleUrl);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          errors.article_url = "Enter a valid article URL.";
        }
      } catch {
        errors.article_url = "Enter a valid article URL.";
      }
    }
  }

  if (values.article_created_date) {
    const parsed = new Date(values.article_created_date);
    if (Number.isNaN(parsed.getTime())) {
      errors.article_created_date = "Enter a valid date and time.";
    }
  }

  return errors;
}

export function NewsForm({ onCreated }: { onCreated: (news: News) => Promise<void> | void }) {
  const [values, setValues] = useState<NewsFormValues>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updateField(name: FieldName, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => {
      if (!current[name]) {
        return current;
      }
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccess(null);
    setFormError(null);

    const errors = validateForm(values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const created = await createNews({
        header: values.header.trim(),
        summary: values.summary.trim(),
        keywords: values.keywords.trim() ? values.keywords.trim() : null,
        source: values.source.trim(),
        article_url: values.article_url.trim() ? values.article_url.trim() : null,
        article_created_date: values.article_created_date
          ? new Date(values.article_created_date).toISOString()
          : null,
      });

      setValues(EMPTY_FORM);
      setSuccess("News article created successfully.");
      await onCreated(created);
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.status >= 500 || error.status === 0
            ? "Unable to create the news article. Please try again."
            : error.message
          : "Unable to create the news article. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="news-card" aria-labelledby="create-news-heading">
      <h3 id="create-news-heading">Create News</h3>

      <form className="news-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <div className="field">
          <label htmlFor="header">Header</label>
          <input
            id="header"
            name="header"
            type="text"
            maxLength={500}
            value={values.header}
            onChange={(event) => updateField("header", event.target.value)}
            required
            disabled={submitting}
            aria-invalid={Boolean(fieldErrors.header)}
            aria-describedby={fieldErrors.header ? "header-error" : undefined}
          />
          {fieldErrors.header ? (
            <p id="header-error" className="field-error">
              {fieldErrors.header}
            </p>
          ) : null}
        </div>

        <div className="field">
          <label htmlFor="summary">Summary</label>
          <textarea
            id="summary"
            name="summary"
            rows={5}
            value={values.summary}
            onChange={(event) => updateField("summary", event.target.value)}
            required
            disabled={submitting}
            aria-invalid={Boolean(fieldErrors.summary)}
            aria-describedby={fieldErrors.summary ? "summary-error" : undefined}
          />
          {fieldErrors.summary ? (
            <p id="summary-error" className="field-error">
              {fieldErrors.summary}
            </p>
          ) : null}
        </div>

        <div className="news-form__row">
          <div className="field">
            <label htmlFor="keywords">Keywords</label>
            <input
              id="keywords"
              name="keywords"
              type="text"
              value={values.keywords}
              onChange={(event) => updateField("keywords", event.target.value)}
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.keywords)}
              aria-describedby={fieldErrors.keywords ? "keywords-error" : undefined}
            />
            {fieldErrors.keywords ? (
              <p id="keywords-error" className="field-error">
                {fieldErrors.keywords}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="source">Source</label>
            <input
              id="source"
              name="source"
              type="text"
              maxLength={500}
              value={values.source}
              onChange={(event) => updateField("source", event.target.value)}
              required
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.source)}
              aria-describedby={fieldErrors.source ? "source-error" : undefined}
            />
            {fieldErrors.source ? (
              <p id="source-error" className="field-error">
                {fieldErrors.source}
              </p>
            ) : null}
          </div>
        </div>

        <div className="news-form__row">
          <div className="field">
            <label htmlFor="article_url">Article URL</label>
            <input
              id="article_url"
              name="article_url"
              type="url"
              value={values.article_url}
              onChange={(event) => updateField("article_url", event.target.value)}
              placeholder="https://"
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.article_url)}
              aria-describedby={fieldErrors.article_url ? "article-url-error" : undefined}
            />
            {fieldErrors.article_url ? (
              <p id="article-url-error" className="field-error">
                {fieldErrors.article_url}
              </p>
            ) : null}
          </div>

          <div className="field">
            <label htmlFor="article_created_date">Article Created Date</label>
            <input
              id="article_created_date"
              name="article_created_date"
              type="datetime-local"
              value={values.article_created_date}
              onChange={(event) => updateField("article_created_date", event.target.value)}
              disabled={submitting}
              aria-invalid={Boolean(fieldErrors.article_created_date)}
              aria-describedby={fieldErrors.article_created_date ? "article-created-date-error" : undefined}
            />
            {fieldErrors.article_created_date ? (
              <p id="article-created-date-error" className="field-error">
                {fieldErrors.article_created_date}
              </p>
            ) : null}
          </div>
        </div>

        {formError ? (
          <p className="form-error" role="alert">
            {formError}
          </p>
        ) : null}

        {success ? (
          <p className="form-success" role="status">
            {success}
          </p>
        ) : null}

        <div className="news-form__actions">
          <button className="button button--primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner spinner--on-dark" aria-hidden="true" />
                Creating...
              </>
            ) : (
              "Create News"
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
