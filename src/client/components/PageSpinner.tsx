import "./PageSpinner.css";

export function PageSpinner({ label }: { label: string }) {
  return (
    <div className="page-spinner" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span className="page-spinner__label">{label}</span>
    </div>
  );
}
