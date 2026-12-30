import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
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

interface AssistantPanelProps {
  session: ChatSession;
  sessions: ChatSession[];
  dataSource: "demo" | "plaid";
  onNewConversation: () => void;
  onDataSourceChange: (source: "demo" | "plaid") => void;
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
  const [draft, setDraft] = useState("");
  const messageListRef = useRef<HTMLDivElement>(null);
  const suggestions = dataSource === "plaid" ? plaidSuggestions : demoSuggestions;

  useEffect(() => {
    messageListRef.current?.scrollTo({
      top: messageListRef.current.scrollHeight,
      behavior: "smooth"
    });
  }, [session.messages, isLoading]);

  function submit(text = draft) {
    const clean = text.trim();
    if (!clean || isLoading) return;
    onSendMessage(clean);
    setDraft("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  return (
    <section className="assistant-panel" id="chat-main" aria-label="Conversa com MatriX IA">
      <header className="assistant-header">
        <div className="assistant-identity">
          <div className="assistant-avatar">M</div>
          <div>
            <h2>MatriX IA</h2>
            <p><span className="local-dot" />{dataSource === "plaid" ? "Plaid Sandbox · API sob demanda" : "Histórico fictício · resposta local"}</p>
          </div>
        </div>
        <div className="assistant-controls">
          <label className="source-picker">
            <span>FONTE</span>
            <select
              aria-label="Fonte dos dados do chat"
              disabled={isLoading}
              onChange={(event) => onDataSourceChange(event.target.value as "demo" | "plaid")}
              value={dataSource}
            >
              <option value="demo">Histórico fictício</option>
              <option value="plaid">Plaid Sandbox (API)</option>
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
        {session.messages.length === 1 && session.messages[0].role === "assistant" && (
          <div className="quick-prompts" aria-label="Perguntas sugeridas">
            {suggestions.map((suggestion) => (
              <button key={suggestion} className="prompt-chip" onClick={() => submit(suggestion)} type="button">
                {suggestion}<span aria-hidden="true">↗</span>
              </button>
            ))}
          </div>
        )}
        {isLoading && (
          <div className="chat-message assistant loading-message" role="status">
            <div className="message-avatar">M</div>
            <div className="message-content"><p className="message-text">
              {dataSource === "plaid"
                ? "AGUARDE — consultando a Plaid Sandbox e analisando o período solicitado…"
                : "Analisando o histórico local fictício…"}
            </p></div>
          </div>
        )}
      </div>

      <form className="composer" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="chat-draft">Escreva sua pergunta financeira</label>
        <textarea
          id="chat-draft"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Pergunte sobre suas contas, gastos ou saldos..."
          rows={1}
          maxLength={500}
        />
        <button className="send-button" type="submit" disabled={!draft.trim() || isLoading} aria-label="Enviar mensagem">
          <span aria-hidden="true">↑</span>
        </button>
      </form>
      <p className="composer-hint">Enter para enviar · Shift+Enter para pular linha</p>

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
