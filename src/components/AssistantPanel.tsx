import { useEffect, useRef, useState } from "react";
import { bankAssistantConfigured } from "../lib/supabase/client";
import type { AssistantReply } from "../lib/finance/types";

export interface ChatMessage extends AssistantReply {
  id: string;
  role: "assistant" | "user";
  createdAt: string;
  source?: ChatDataSource;
  failed?: boolean;
  retryText?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type ChatDataSource = "demo" | "plaid" | "bank";

interface AssistantPanelProps {
  session: ChatSession;
  sessions: ChatSession[];
  dataSource: ChatDataSource;
  onNewConversation: () => void;
  onDataSourceChange: (source: ChatDataSource) => void;
  onSelectConversation: (id: string) => void;
  onSendMessage: (text: string) => void;
  onRetryMessage?: (text: string) => void;
  onClearHistory?: () => void;
  periodLabel?: string;
  isLoading: boolean;
}

interface SuggestionGroup {
  title: string;
  items: string[];
}

const demoSuggestions: SuggestionGroup[] = [
  { title: "Contas e saldos", items: ["Mostrar minhas contas", "Consultar meus saldos"] },
  { title: "Despesas e receitas", items: ["Quanto gastei com alimentação?", "Comparar os gastos por categoria em 2025 e 2026"] },
  { title: "Visão geral", items: ["Mostrar visão dos últimos 24 meses"] }
];

const plaidSuggestions: SuggestionGroup[] = [
  { title: "Contas e saldos", items: ["Mostrar minhas contas", "Consultar meus saldos"] },
  { title: "Extrato e análises", items: ["Ver minhas 5 últimas transações", "Mostrar o extrato da conta corrente", "Quais são meus três maiores padrões de gasto?"] },
  { title: "Gastos por categoria", items: ["Quanto gastei com transporte nos últimos 12 meses?", "Quanto gastei com alimentação no último ano?", "Resumir minhas movimentações por categoria"] }
];

const bankSuggestions: SuggestionGroup[] = [
  {
    title: "Perguntas frequentes",
    items: [
      "O que é Open Finance e como funciona?",
      "Como funcionam os juros do cheque especial?",
      "Quais são os cuidados para não cair em golpes?",
      "Como organizar meu orçamento mensal?"
    ]
  }
];

const SOURCE_LABELS: Record<ChatDataSource, string> = {
  demo: "Histórico fictício",
  plaid: "Plaid Sandbox (API)",
  bank: "API do banco (RAG)"
};

const SOURCE_DESCRIPTIONS: Record<ChatDataSource, string> = {
  demo: "respostas locais sobre dados fictícios",
  plaid: "consultas reais à Plaid Sandbox",
  bank: "API própria do banco com RAG"
};

const SOURCE_SHORT: Record<ChatDataSource, string> = {
  demo: "Histórico fictício",
  plaid: "Plaid Sandbox",
  bank: "API do banco"
};

export default function AssistantPanel({
  session,
  sessions,
  dataSource,
  onNewConversation,
  onDataSourceChange,
  onSelectConversation,
  onSendMessage,
  onRetryMessage,
  onClearHistory,
  periodLabel,
  isLoading
}: AssistantPanelProps) {
  const messageListRef = useRef<HTMLDivElement>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const suggestionGroups = dataSource === "plaid"
    ? plaidSuggestions
    : dataSource === "bank"
      ? bankSuggestions
      : demoSuggestions;

  useEffect(() => {
    messageListRef.current?.scrollTo({
      top: messageListRef.current.scrollHeight,
      behavior: "smooth"
    });
  }, [session.messages, isLoading]);

  function submit(text: string) {
    const clean = text.trim();
    if (!clean || isLoading) return;
    onSendMessage(clean);
  }

  async function copyAnswer(message: ChatMessage) {
    try {
      await navigator.clipboard.writeText(message.text);
      setCopiedId(message.id);
      window.setTimeout(() => setCopiedId((current) => (current === message.id ? null : current)), 1600);
    } catch {
      // Clipboard indisponível: o texto continua selecionável na bolha.
    }
  }

  return (
    <section className="assistant-panel" id="chat-main" aria-label="Perguntas frequentes financeiras">
      <header className="assistant-header">
        <div className="assistant-identity">
          <div className="assistant-avatar">M</div>
          <div>
            <h2>MatriX Assistente</h2>
            <p><span className="local-dot" />{SOURCE_LABELS[dataSource]} · {SOURCE_DESCRIPTIONS[dataSource]}</p>
          </div>
        </div>
        <div className="assistant-controls">
          <label className="source-picker">
            <span>FONTE</span>
            <select
              aria-label="Fonte dos dados do assistente"
              disabled={isLoading}
              onChange={(event) => onDataSourceChange(event.target.value as ChatDataSource)}
              value={dataSource}
            >
              <option value="demo">Histórico fictício</option>
              <option value="plaid">Plaid Sandbox (API)</option>
              <option value="bank" disabled={!bankAssistantConfigured}>
                API do banco (RAG){bankAssistantConfigured ? "" : " — não configurada"}
              </option>
            </select>
          </label>
          <button className="button button-quiet" onClick={onNewConversation} type="button">
            <span aria-hidden="true">＋</span> Nova conversa
          </button>
          {onClearHistory && (
            <button
              aria-label="Limpar histórico de conversas"
              className="button button-quiet button-danger"
              onClick={onClearHistory}
              title="Apagar todas as conversas salvas neste navegador"
              type="button"
            >
              Limpar
            </button>
          )}
        </div>
      </header>

      <div className="chat-thread" ref={messageListRef} aria-live="polite">
        {session.messages.map((message) => (
          <article className={`chat-message ${message.role}`} key={message.id}>
            {message.role === "assistant" && <div className="message-avatar">M</div>}
            <div className="message-content">
              <p className="message-text">{message.text}</p>
              {message.table && message.table.length > 0 && (
                <div className="message-table-wrap">
                  <table className="message-table">
                    <thead>
                      <tr>
                        {Object.keys(message.table[0]).map((heading) => <th key={heading}>{heading}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {message.table.map((row, rowIndex) => (
                        <tr key={`${message.id}-${rowIndex}`}>
                          {Object.values(row).map((value, cellIndex) => <td key={`${rowIndex}-${cellIndex}`}>{value}</td>)}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {message.role === "assistant" && (
                <div className="message-actions">
                  <button
                    aria-label="Copiar resposta"
                    className="message-action"
                    onClick={() => copyAnswer(message)}
                    type="button"
                  >
                    {copiedId === message.id ? "Copiado!" : "Copiar"}
                  </button>
                  {message.failed && message.retryText && onRetryMessage && (
                    <button
                      className="message-action retry-action"
                      onClick={() => onRetryMessage(message.retryText!)}
                      type="button"
                    >
                      Tentar novamente
                    </button>
                  )}
                </div>
              )}
              <time dateTime={message.createdAt}>
                {message.source ? `${SOURCE_SHORT[message.source]} · ` : ""}
                {new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" })
                  .format(new Date(message.createdAt))}
              </time>
            </div>
          </article>
        ))}
        {isLoading && (
          <div className="chat-message assistant loading-message" role="status" aria-label="Assistente respondendo">
            <div className="message-avatar">M</div>
            <div className="message-content">
              <p className="sr-only">
                {dataSource === "plaid"
                  ? "Consultando a Plaid Sandbox e analisando o período solicitado."
                  : dataSource === "bank"
                    ? "Consultando a API do banco."
                    : "Analisando o histórico local fictício."}
              </p>
              <div className="skeleton-bubble" aria-hidden="true">
                <span className="skeleton-line wide" />
                <span className="skeleton-line" />
                <span className="skeleton-line short" />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="suggestions-panel">
        <p className="suggestions-label">
          PERGUNTAS RÁPIDAS{periodLabel ? ` · Painel: ${periodLabel}` : ""}
        </p>
        <div className="quick-prompts" aria-label="Perguntas sugeridas">
          {suggestionGroups.map((group) => (
            <div className="suggestion-group" key={group.title}>
              <span className="suggestion-group-title">{group.title}</span>
              <div className="suggestion-group-items">
                {group.items.map((suggestion) => (
                  <button
                    className="prompt-chip"
                    disabled={isLoading}
                    key={suggestion}
                    onClick={() => submit(suggestion)}
                    type="button"
                  >
                    {suggestion}<span aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <details className="mobile-history">
        <summary>Histórico de conversas ({sessions.length})</summary>
        <div className="mobile-history-list">
          {sessions.map((item) => (
            <button
              className={item.id === session.id ? "history-item selected" : "history-item"}
              key={item.id}
              onClick={() => onSelectConversation(item.id)}
              type="button"
            >
              <span>{item.title}</span>
              <small>{new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(new Date(item.updatedAt))}</small>
            </button>
          ))}
        </div>
      </details>
    </section>
  );
}
