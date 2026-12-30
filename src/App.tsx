import { useEffect, useState } from "react";
import demoData from "./data/financial-demo.json";
import AnalyticsDashboard from "./components/AnalyticsDashboard";
import AssistantPanel, { type ChatDataSource, type ChatMessage, type ChatSession } from "./components/AssistantPanel";
import { clearChatSessions, loadChatSessions, saveChatSessions } from "./lib/chat/storage";
import FinanceOverview, { type DashboardTab } from "./components/FinanceOverview";
import HelpSection from "./components/HelpSection";
import MonthlyFlowPanel from "./components/MonthlyFlowPanel";
import MatrixLogo from "./components/MatrixLogo";
import PlaidSandboxPanel from "./components/PlaidSandboxPanel";
import ProfileSection from "./components/ProfileSection";
import {
  answerQuestion,
  buildAccountSummaryForRag,
  DEFAULT_FILTERS,
  periodMonths
} from "./lib/finance/calculations";
import { formatDate } from "./lib/finance/formatting";
import { askBankAssistant, askPlaidSandbox, bankAssistantConfigured } from "./lib/supabase/client";
import type { Currency, FinanceDataset, FinanceFilters } from "./lib/finance/types";

const dataset = demoData as FinanceDataset;
const ACTIVE_SESSION_KEY = "matrix-bank-active-chat-v1";
const THEME_KEY = "matrix-bank-theme-v1";

type ThemeName = "light" | "ocean" | "dark";
const THEMES: Array<{ id: ThemeName; label: string }> = [
  { id: "light", label: "Tema claro" },
  { id: "ocean", label: "Tema oceano" },
  { id: "dark", label: "Tema noturno" }
];

function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `chat-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function welcomeMessage(): ChatMessage {
  return {
    id: createId(),
    role: "assistant",
    createdAt: new Date().toISOString(),
    text: "Olá! Sou o MatriX Assistente. O que você quer entender sobre suas finanças? Digite sua pergunta abaixo ou escolha uma sugestão rápida — as respostas usam apenas os dados disponíveis da fonte selecionada."
  };
}

function newSession(): ChatSession {
  const now = new Date().toISOString();
  return { id: createId(), title: "Nova conversa", updatedAt: now, messages: [welcomeMessage()] };
}

function readSessions(): ChatSession[] {
  return loadChatSessions() ?? [newSession()];
}

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>(readSessions);
  const [activeSessionId, setActiveSessionId] = useState(
    () => localStorage.getItem(ACTIVE_SESSION_KEY) ?? ""
  );
  const [filters, setFilters] = useState<FinanceFilters>(DEFAULT_FILTERS);
  const [dataSource, setDataSource] = useState<ChatDataSource>("demo");
  const [loadingSessionId, setLoadingSessionId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState("chat-main");
  const [theme, setTheme] = useState<ThemeName>(
    () => (localStorage.getItem(THEME_KEY) as ThemeName | null) ?? "light"
  );
  const [dashboardTab, setDashboardTab] = useState<DashboardTab>("resumo");

  const activeSession = sessions.find((session) => session.id === activeSessionId) ?? sessions[0];

  useEffect(() => {
    saveChatSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    if (activeSession) localStorage.setItem(ACTIVE_SESSION_KEY, activeSession.id);
  }, [activeSession]);

  useEffect(() => {
    localStorage.setItem(THEME_KEY, theme);
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  function startConversation() {
    const conversation = newSession();
    setSessions((current) => [conversation, ...current].slice(0, 30));
    setActiveSessionId(conversation.id);
  }

  function selectConversation(id: string) {
    setActiveSessionId(id);
  }

  async function sendMessage(text: string, options?: { skipUserMessage?: boolean }) {
    if (!activeSession || !text.trim()) return;
    const sessionId = activeSession.id;
    const selectedDataSource = dataSource;
    const cleanText = text.trim();
    const userMessage: ChatMessage = {
      id: createId(),
      role: "user",
      createdAt: new Date().toISOString(),
      text: cleanText
    };

    setSessions((current) => current.map((session) => {
      if (session.id !== sessionId) return session;
      const withUser = options?.skipUserMessage
        ? session.messages
        : [...session.messages, userMessage];
      const title = !options?.skipUserMessage && session.messages.length <= 1
        ? cleanText.slice(0, 42)
        : session.title;
      return {
        ...session,
        title,
        updatedAt: options?.skipUserMessage ? session.updatedAt : userMessage.createdAt,
        messages: withUser
      };
    }));
    setLoadingSessionId(sessionId);

    try {
      const reply = selectedDataSource === "plaid"
        ? await askPlaidSandbox(cleanText).then(({ text: replyText, table }) => ({ text: replyText, table }))
        : selectedDataSource === "bank"
          ? await askBankAssistant(cleanText, buildAccountSummaryForRag(dataset, filters))
          : answerQuestion(cleanText, dataset, filters);
      const assistantMessage: ChatMessage = {
        id: createId(),
        role: "assistant",
        createdAt: new Date().toISOString(),
        source: selectedDataSource,
        ...reply
      };
      setSessions((current) => current.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              updatedAt: assistantMessage.createdAt,
              messages: [...session.messages, assistantMessage]
            }
          : session
      ));
    } catch (error) {
      const assistantMessage: ChatMessage = {
        id: createId(),
        role: "assistant",
        createdAt: new Date().toISOString(),
        source: selectedDataSource,
        failed: true,
        retryText: cleanText,
        text: `Não foi possível consultar ${selectedDataSource === "bank" ? "a API do banco" : selectedDataSource === "plaid" ? "a Plaid Sandbox" : "o histórico local"}. ${error instanceof Error ? error.message : "Tente novamente."}`
      };
      setSessions((current) => current.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              updatedAt: assistantMessage.createdAt,
              messages: [...session.messages, assistantMessage]
            }
          : session
      ));
    } finally {
      setLoadingSessionId((current) => current === sessionId ? null : current);
    }
  }

  function retryAnswer(text: string) {
    if (!activeSession) return;
    setSessions((current) => current.map((session) =>
      session.id === activeSession.id
        ? {
            ...session,
            messages: session.messages.filter(
              (message) => !(message.role === "assistant" && message.failed)
            )
          }
        : session
    ));
    void sendMessage(text, { skipUserMessage: true });
  }

  function clearHistory() {
    if (!window.confirm("Apagar todo o histórico de conversas salvo neste navegador?")) return;
    clearChatSessions();
    setSessions([newSession()]);
    setActiveSessionId("");
  }

  function navigateTo(section: string) {
    setActiveSection(section);
    document.getElementById(section)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function navigateToDashboard(tab: DashboardTab) {
    setDashboardTab(tab);
    setActiveSection("dashboard");
    document.getElementById("dashboard")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openMonthInStatement(month: string) {
    setFilters((current) => ({ ...current, month, period: "all" }));
    setDashboardTab("extrato");
    setActiveSection("dashboard");
    document.getElementById("dashboard")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openCategoryInStatement(category: string, currency: Currency) {
    setFilters((current) => ({ ...current, category, currency, period: "all", month: "all" }));
    setDashboardTab("extrato");
    setActiveSection("dashboard");
    document.getElementById("dashboard")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openAccountInStatement(accountId: string) {
    setFilters((current) => ({ ...current, accountId }));
    setDashboardTab("extrato");
    setActiveSection("dashboard");
    document.getElementById("dashboard")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (!activeSession) return null;

  const activeSourceLabel = dataSource === "plaid"
    ? "Plaid Sandbox"
    : dataSource === "bank"
      ? bankAssistantConfigured ? "API RAG live" : "RAG simulado"
      : "Histórico local";

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Bom dia" : hour < 18 ? "Boa tarde" : "Boa noite";
  const todayLabel = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  }).format(now);
  const depositAccounts = dataset.accounts.filter((account) => account.classification === "asset").length;
  const periodSet = periodMonths(filters.period, dataset);
  const periodKeys = periodSet ? [...periodSet] : null;
  const shortPeriod = (key: string) => {
    const [year, month] = key.split("-").map(Number);
    return new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" })
      .format(new Date(year, month - 1, 1));
  };
  const assistantPeriodLabel = filters.dateFrom || filters.dateTo
    ? `${filters.dateFrom ? formatDate(filters.dateFrom) : formatDate(dataset.metadata.periodStart)} – ${filters.dateTo ? formatDate(filters.dateTo) : formatDate(dataset.metadata.periodEnd)}`
    : !periodKeys
      ? "todo o período"
      : periodKeys.length === 1
        ? shortPeriod(periodKeys[0])
        : `${shortPeriod(periodKeys[0])} – ${shortPeriod(periodKeys[periodKeys.length - 1])}`;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#chat-main" onClick={(event) => {
          event.preventDefault();
          navigateTo("chat-main");
        }}>
          <span className="brand-mark"><MatrixLogo size={34} /></span>
          <span className="brand-name">MatriX<small>BANK</small></span>
        </a>

        <nav className="primary-nav" aria-label="Navegação principal">
          <button className={activeSection === "chat-main" ? "nav-link active" : "nav-link"} onClick={() => navigateTo("chat-main")} type="button">
            <span className="nav-glyph">◉</span><span>Assistente</span>
          </button>
          <button className={activeSection === "dashboard" && dashboardTab === "contas" ? "nav-link active" : "nav-link"} onClick={() => navigateToDashboard("contas")} type="button">
            <span className="nav-glyph">▦</span><span>Contas e saldos</span>
          </button>
          <button className={activeSection === "dashboard" && dashboardTab === "extrato" ? "nav-link active" : "nav-link"} onClick={() => navigateToDashboard("extrato")} type="button">
            <span className="nav-glyph">↕</span><span>Extrato</span>
          </button>
          <button className={activeSection === "insights" ? "nav-link active" : "nav-link"} onClick={() => navigateTo("insights")} type="button">
            <span className="nav-glyph">◔</span><span>Análises</span>
          </button>
          <button className={activeSection === "perfil" ? "nav-link active" : "nav-link"} onClick={() => navigateTo("perfil")} type="button">
            <span className="nav-glyph">◎</span><span>Perfil</span>
          </button>
          <button className={activeSection === "ajuda" ? "nav-link active" : "nav-link"} onClick={() => navigateTo("ajuda")} type="button">
            <span className="nav-glyph">?</span><span>Ajuda</span>
          </button>
        </nav>

        <div className="history-section">
          <div className="history-heading"><span>CONVERSAS RECENTES</span><button aria-label="Nova conversa" onClick={startConversation} type="button">＋</button></div>
          <div className="history-list">
            {sessions.map((session) => (
              <button
                className={session.id === activeSession.id ? "history-item selected" : "history-item"}
                key={session.id}
                onClick={() => selectConversation(session.id)}
                type="button"
              >
                <span className="history-icon">◷</span>
                <span className="history-title">{session.title}</span>
              </button>
            ))}
          </div>
        </div>

        <button className="profile-card profile-card-button" onClick={() => navigateTo("perfil")} type="button">
          <div className="profile-avatar">M</div>
          <div><strong>Cliente DIO</strong><small>Ver perfil fictício</small></div>
          <span className="profile-menu" aria-hidden="true">›</span>
        </button>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-greeting">
            <p className="eyebrow">SEU ESPAÇO FINANCEIRO</p>
            <h1>{greeting}, Cliente DIO</h1>
            <p className="topbar-subtitle">
              {todayLabel} · {depositAccounts} contas de depósito · {dataset.transactions.length} movimentações fictícias
            </p>
          </div>
          <div className="topbar-actions">
            <div className="theme-switcher" role="group" aria-label="Tema visual">
              {THEMES.map((item) => (
                <button
                  aria-label={item.label}
                  aria-pressed={theme === item.id}
                  className={`theme-dot ${item.id}${theme === item.id ? " active" : ""}`}
                  key={item.id}
                  onClick={() => setTheme(item.id)}
                  title={item.label}
                  type="button"
                />
              ))}
            </div>
            <span className={`source-chip ${dataSource}`}>{activeSourceLabel}</span>
            <span className="demo-badge"><i /> Demonstração · Dados fictícios</span>
            <button className="mobile-history-button" onClick={() => document.querySelector(".mobile-history")?.scrollIntoView({ behavior: "smooth" })} type="button">
              Histórico
            </button>
          </div>
        </header>

        <div className="workspace-grid">
          <AssistantPanel
            dataSource={dataSource}
            isLoading={loadingSessionId === activeSession.id}
            onDataSourceChange={setDataSource}
            onNewConversation={startConversation}
            onSelectConversation={selectConversation}
            onSendMessage={sendMessage}
            onRetryMessage={retryAnswer}
            onClearHistory={clearHistory}
            periodLabel={assistantPeriodLabel}
            session={activeSession}
            sessions={sessions}
          />
          <FinanceOverview
            dataset={dataset}
            filters={filters}
            setFilters={setFilters}
            tab={dashboardTab}
            onTabChange={setDashboardTab}
          />
        </div>
        <MonthlyFlowPanel
          dataset={dataset}
          filters={filters}
          setFilters={setFilters}
          onOpenMonth={openMonthInStatement}
        />
        <AnalyticsDashboard
          dataset={dataset}
          onOpenMonth={openMonthInStatement}
          onSelectAccount={openAccountInStatement}
          onSelectCategory={openCategoryInStatement}
        />
        <PlaidSandboxPanel />
        <ProfileSection
          dataset={dataset}
          onOpenHelp={() => navigateTo("ajuda")}
          onOpenStatement={() => navigateToDashboard("extrato")}
          onThemeChange={setTheme}
          sessionCount={sessions.length}
          theme={theme}
        />
        <HelpSection />

        <footer className="app-footer">
          <span>MatriX Bank · Projeto educacional DIO</span>
          <span>Extrato local fictício · Plaid Sandbox disponível sob demanda</span>
        </footer>
      </main>
    </div>
  );
}
