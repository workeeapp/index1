import type { KeyboardEvent } from "react";
import "./Tabs.css";

export interface TabItem {
  id: string;
  label: string;
}

interface TabsProps {
  tabs: TabItem[];
  activeId: string;
  onChange: (id: string) => void;
  labelledBy?: string;
}

export function Tabs({ tabs, activeId, onChange, labelledBy }: TabsProps) {
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = tabs.findIndex((tab) => tab.id === activeId);
    if (currentIndex < 0) {
      return;
    }

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      const next = tabs[(currentIndex + 1) % tabs.length];
      if (next) {
        onChange(next.id);
      }
    }

    if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      const previous = tabs[(currentIndex - 1 + tabs.length) % tabs.length];
      if (previous) {
        onChange(previous.id);
      }
    }
  }

  return (
    <div className="tabs" role="tablist" aria-labelledby={labelledBy} onKeyDown={handleKeyDown}>
      {tabs.map((tab) => {
        const selected = tab.id === activeId;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            className={`tabs__tab ${selected ? "tabs__tab--active" : ""}`}
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
