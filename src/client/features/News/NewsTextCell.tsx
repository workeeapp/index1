import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { previewText } from "./format.ts";

interface NewsTextCellProps {
  value: string | null;
  maxLength?: number;
  className?: string;
  label: string;
  display?: string;
  href?: string;
}

interface CellDialogState {
  title: string;
  text: string;
  left: number;
  top: number;
  width: number;
}

export function NewsTextCell({
  value,
  maxLength = 80,
  className,
  label,
  display,
  href,
}: NewsTextCellProps) {
  const { preview: clipped, full } = previewText(value, maxLength);
  const preview = display ?? clipped;
  const canOpen = Boolean(full) && full !== "—";
  const [dialog, setDialog] = useState<CellDialogState | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const cellRef = useRef<HTMLTableCellElement | null>(null);
  const dialogTitleId = useId();

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  const closeDialog = useCallback(() => {
    clearHideTimer();
    setDialog(null);
  }, [clearHideTimer]);

  const openDialog = useCallback(() => {
    if (!canOpen || !cellRef.current) {
      return;
    }

    clearHideTimer();
    const anchor = cellRef.current.getBoundingClientRect();
    const dialogWidth = Math.min(420, window.innerWidth - 24);
    const left = Math.max(12, Math.min(anchor.left, window.innerWidth - dialogWidth - 12));
    const top =
      window.innerHeight - anchor.bottom < 200
        ? Math.max(12, anchor.top - 196)
        : Math.min(anchor.bottom + 8, window.innerHeight - 16);
    setDialog({ title: label, text: full, left, top, width: dialogWidth });
  }, [canOpen, clearHideTimer, full, label]);

  const scheduleClose = useCallback(() => {
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      setDialog(null);
      hideTimerRef.current = null;
    }, 120);
  }, [clearHideTimer]);

  useEffect(() => () => clearHideTimer(), [clearHideTimer]);

  useEffect(() => {
    if (!dialog) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeDialog();
      }
    }

    function onScroll() {
      closeDialog();
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [closeDialog, dialog]);

  return (
    <td
      ref={cellRef}
      className={className}
      dir="auto"
      tabIndex={canOpen ? 0 : undefined}
      onMouseEnter={canOpen ? openDialog : undefined}
      onMouseLeave={canOpen ? scheduleClose : undefined}
      onFocus={canOpen ? openDialog : undefined}
      onBlur={canOpen ? scheduleClose : undefined}
    >
      {href ? (
        <a
          className="news-table__article-link"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${label}: ${full}`}
        >
          {preview}
        </a>
      ) : (
        <span className="news-table__cell-text">{preview}</span>
      )}
      {dialog
        ? createPortal(
            <div
              className="news-cell-dialog"
              role="dialog"
              aria-modal="false"
              aria-labelledby={dialogTitleId}
              style={{ left: dialog.left, top: dialog.top, width: dialog.width }}
              onMouseEnter={clearHideTimer}
              onMouseLeave={scheduleClose}
            >
              <p id={dialogTitleId} className="news-cell-dialog__title">
                {dialog.title}
              </p>
              <p className="news-cell-dialog__body" dir="auto">
                {dialog.text}
              </p>
            </div>,
            document.body,
          )
        : null}
    </td>
  );
}
