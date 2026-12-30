import type { ChatMessage, ChatSession } from "../../components/AssistantPanel";
import type { ChatHighlight, RagCitation, RagStep, RagTrace } from "../finance/types";

export const CHAT_STORAGE_KEY = "matrix-bank-chat-history-v1";
const MAX_SESSIONS = 30;
const MAX_MESSAGES_PER_SESSION = 200;
const FALLBACK_SESSIONS = 10;
const FALLBACK_MESSAGES = 60;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sanitizeRagTrace(value: unknown): RagTrace | undefined {
  if (!isRecord(value)) return undefined;
  if (value.mode !== "simulated" && value.mode !== "live") return undefined;
  if (typeof value.endpoint !== "string" || typeof value.modelLabel !== "string") return undefined;
  if (typeof value.totalLatencyMs !== "number" || !Number.isFinite(value.totalLatencyMs)) return undefined;
  if (!isRecord(value.estimatedTokens)) return undefined;
  const { prompt, context, completion } = value.estimatedTokens;
  if (typeof prompt !== "number" || typeof context !== "number" || typeof completion !== "number") return undefined;
  if (!Array.isArray(value.steps) || !Array.isArray(value.citations)) return undefined;

  const steps: RagStep[] = value.steps.filter((step): step is RagStep =>
    isRecord(step) &&
    typeof step.id === "string" &&
    typeof step.title === "string" &&
    (step.status === "ok" || step.status === "guardrail") &&
    typeof step.latencyMs === "number" &&
    Number.isFinite(step.latencyMs) &&
    typeof step.detail === "string"
  );
  const citations: RagCitation[] = value.citations.filter((citation): citation is RagCitation =>
    isRecord(citation) &&
    typeof citation.docId === "string" &&
    typeof citation.title === "string" &&
    typeof citation.category === "string" &&
    typeof citation.version === "string" &&
    typeof citation.updatedAt === "string" &&
    typeof citation.score === "number" &&
    Number.isFinite(citation.score) &&
    typeof citation.excerpt === "string"
  );
  if (!steps.length || steps.length !== value.steps.length || citations.length !== value.citations.length) {
    return undefined;
  }

  return {
    mode: value.mode,
    endpoint: value.endpoint,
    modelLabel: value.modelLabel,
    totalLatencyMs: value.totalLatencyMs,
    estimatedTokens: { prompt, context, completion },
    steps,
    citations,
    sampleRequest: isRecord(value.sampleRequest) ? value.sampleRequest : {},
    sampleResponse: isRecord(value.sampleResponse) ? value.sampleResponse : {}
  };
}

function sanitizeMessage(value: unknown): ChatMessage | null {
  if (!isRecord(value)) return null;
  if (typeof value.id !== "string" || typeof value.text !== "string" || typeof value.createdAt !== "string") return null;
  if (value.role !== "user" && value.role !== "assistant") return null;
  const table = Array.isArray(value.table)
    ? value.table.filter((row): row is Record<string, string> =>
        isRecord(row) && Object.values(row).every((cell) => typeof cell === "string"))
    : undefined;
  const highlights: ChatHighlight[] | undefined = Array.isArray(value.highlights)
    ? value.highlights.filter((item): item is ChatHighlight =>
        isRecord(item) &&
        typeof item.label === "string" &&
        typeof item.value === "string" &&
        (item.tone === undefined || item.tone === "neutral" || item.tone === "income" || item.tone === "expense"))
    : undefined;
  const ragTrace = sanitizeRagTrace(value.ragTrace);
  return {
    id: value.id,
    role: value.role,
    createdAt: value.createdAt,
    text: value.text,
    ...(table && table.length ? { table } : {}),
    ...(highlights && highlights.length ? { highlights } : {}),
    ...(ragTrace ? { ragTrace } : {}),
    ...(typeof value.source === "string" ? { source: value.source as ChatMessage["source"] } : {}),
    ...(value.failed === true ? { failed: true, retryText: typeof value.retryText === "string" ? value.retryText : undefined } : {})
  };
}

export function sanitizeChatSessions(value: unknown): ChatSession[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const sessions: ChatSession[] = [];
  for (const entry of value) {
    if (!isRecord(entry)) continue;
    if (typeof entry.id !== "string" || typeof entry.title !== "string" || typeof entry.updatedAt !== "string") continue;
    if (!Array.isArray(entry.messages)) continue;
    const messages = entry.messages
      .map(sanitizeMessage)
      .filter((message): message is ChatMessage => message !== null)
      .slice(-MAX_MESSAGES_PER_SESSION);
    if (!messages.length) continue;
    sessions.push({ id: entry.id, title: entry.title, updatedAt: entry.updatedAt, messages });
    if (sessions.length >= MAX_SESSIONS) break;
  }
  return sessions.length ? sessions : null;
}

export function loadChatSessions(): ChatSession[] | null {
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return null;
    return sanitizeChatSessions(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveChatSessions(sessions: ChatSession[]): void {
  const payload = JSON.stringify(sessions.slice(0, MAX_SESSIONS));
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, payload);
    return;
  } catch {
    // QuotaExceededError ou storage indisponível: tenta um recorte menor.
  }
  try {
    const trimmed = sessions.slice(0, FALLBACK_SESSIONS).map((session) => ({
      ...session,
      messages: session.messages.slice(-FALLBACK_MESSAGES)
    }));
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    try {
      localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      // Storage completamente indisponível: o app segue sem histórico.
    }
  }
}

export function clearChatSessions(): void {
  try {
    localStorage.removeItem(CHAT_STORAGE_KEY);
  } catch {
    // Ignora falhas de storage; a UI já foi reiniciada em memória.
  }
}
