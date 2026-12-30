import { useEffect, useRef } from "react";
import { bankAssistantConfigured } from "../lib/supabase/client";
import type { AssistantReply } from "../lib/finance/types";

export interface ChatMessage extends AssistantReply {
  id: string;
  role: "assistant" | "user";
  createdAt: string;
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
  isLoading: boolean;
}

const demoSuggestions = [
  "Mostrar minhas contas",
  "Consultar meus saldos",
  "Quanto gastei com alimentação?",
  "Comparar os gastos por categoria em 2025 e 2026",
  "Mostrar visão dos últimos 24 meses"
];

const plaidSuggestions = [
  "Mostrar minhas contas",
  "Consultar meus saldos",
  "Ver minhas 5 últimas transações",
  "Mostrar o extrato da conta corrente",
  "Quais são meus três maiores padrões de gasto?",
  "Quanto gastei com transporte nos últimos 12 meses?",
  "Quanto gastei com alimentação no último ano?",
  "Resumir minhas movimentações por categoria"
];

const bankSuggestions = [
  "O que é Open Finance e como funciona?",
  "Como funcionam os juros do cheque especial?",
  "Quais são os cuidados para não cair em golpes?",
  "Como organizar meu orçamento mensal?"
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

export default function AssistantPanel({
  session,
  sessions,
  dataSource,
  onNewConversation,
  onDataSourceChange,
  onSelectConversation,
  onSendMessage,
  isLoading
}: AssistantPanelProps) {
  const messageListRef = useRef<HTMLDivElement>(null);
  const suggestions = dataSource === "plaid"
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
              <time dateTime={message.createdAt}>
                {new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" })
                  .format(new Date(message.createdAt))}
              </time>
            </div>
          </article>
        ))}
        {isLoading && (
          <div className="chat-message assistant loading-message" role="status">
            <div className="message-avatar">M</div>
            <div className="message-content"><p className="message-text">
              {dataSource === "plaid"
                ? "AGUARDE — consultando a Plaid Sandbox e analisando o período solicitado…"
                : dataSource === "bank"
                  ? "AGUARDE — consultando a API do banco…"
                  : "Analisando o histórico local fictício…"}
            </p></div>
          </div>
        )}
      </div>

      <div className="suggestions-panel">
        <p className="suggestions-label">PERGUNTAS RÁPIDAS</p>
        <div className="quick-prompts" aria-label="Perguntas sugeridas">
          {suggestions.map((suggestion) => (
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
