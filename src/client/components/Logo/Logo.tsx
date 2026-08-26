export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`brand ${compact ? "brand--compact" : ""}`}>
      <svg className="brand__mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="currentColor" />
        <rect x="8" y="9" width="16" height="2.5" rx="1.25" fill="#fff" />
        <rect x="8" y="14.75" width="11" height="2.5" rx="1.25" fill="#fff" />
        <rect x="8" y="20.5" width="13.5" height="2.5" rx="1.25" fill="#fff" />
      </svg>
      <span className="brand__name">Index</span>
    </div>
  );
}
