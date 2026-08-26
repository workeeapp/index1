import { useState } from "react";
import { Header } from "../../components/Header/Header.tsx";
import { Tabs } from "../../components/Tabs/Tabs.tsx";
import { News } from "../../features/News/index.ts";
import { ChatApi } from "../../features/ChatApi/index.ts";
import "./Main.css";

const TABS = [
  { id: "news", label: "News" },
  { id: "chat", label: "Chat API" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function MainPage() {
  const [activeTab, setActiveTab] = useState<TabId>("news");

  return (
    <div className="main-page">
      <Header />
      <main className="main-page__content">
        <h1 id="main-tabs-label" className="visually-hidden">
          Workspace
        </h1>
        <Tabs
          tabs={[...TABS]}
          activeId={activeTab}
          onChange={(id) => setActiveTab(id as TabId)}
          labelledBy="main-tabs-label"
        />
        <div
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          className="main-page__panel"
        >
          {activeTab === "news" ? <News /> : <ChatApi />}
        </div>
      </main>
    </div>
  );
}
