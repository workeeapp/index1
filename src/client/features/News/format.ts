export function formatNewsDate(value: string | null): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const pad = (part: number) => String(part).padStart(2, "0");

  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function isHttpUrl(value: string | null | undefined): value is string {
  if (!value) {
    return false;
  }

  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function previewText(
  value: string | null,
  maxLength: number,
): { preview: string; full: string; truncated: boolean } {
  if (!value || value.trim() === "") {
    return { preview: "—", full: "", truncated: false };
  }

  const full = value.trim();
  const compact = full.replace(/\s+/g, " ");
  if (compact.length <= maxLength && compact === full) {
    return { preview: compact, full, truncated: false };
  }

  const preview = compact.length <= maxLength ? compact : `${compact.slice(0, maxLength).trimEnd()}…`;
  return { preview, full, truncated: true };
}
