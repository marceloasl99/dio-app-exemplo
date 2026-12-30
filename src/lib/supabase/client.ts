import { createClient } from "@supabase/supabase-js";
import type { AssistantReply, RagAccountContext } from "../finance/types";
import type { PlaidChatResponse, PlaidSandboxResponse } from "../plaid/types";
import { simulateBankRagAssistant } from "../rag/bankAssistantSim";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const supabaseClient = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: false,
        persistSession: true
      }
    })
  : null;

function friendlyInvokeError(error: unknown): Error {
  const name = error instanceof Error ? error.name : "";
  if (name === "FunctionsFetchError" || name === "TypeError" || error instanceof TypeError) {
    return new Error(
      "Sem conexão com o backend (modo offline ou timeout). Verifique sua internet e tente novamente; o histórico local continua disponível."
    );
  }
  return error instanceof Error ? error : new Error(String(error));
}

async function invokePlaid<T>(body: Record<string, string>): Promise<T> {
  if (!supabaseClient) {
    throw new Error("Integração não configurada: defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para habilitar a consulta Sandbox.");
  }

  const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
  if (sessionError) throw new Error(`Não foi possível iniciar a sessão de teste: ${sessionError.message}`);

  if (!sessionData.session) {
    const { error } = await supabaseClient.auth.signInAnonymously();
    if (error) {
      throw new Error(`Não foi possível criar a sessão anônima. Habilite Anonymous Sign-Ins no Supabase: ${error.message}`);
    }
  }

  let data: T | null = null;
  let error: unknown = null;
  try {
    const result = await supabaseClient.functions.invoke<T>("plaid-sandbox-data", {
      body
    });
    data = result.data;
    error = result.error;
  } catch (invokeError) {
    throw friendlyInvokeError(invokeError);
  }
  if (error) {
    const context = "context" in (error as object) ? (error as { context?: unknown }).context : null;
    if (context instanceof Response) {
      const payload: unknown = await context.clone().json().catch(() => null);
      if (payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string") {
        throw new Error(payload.message);
      }
    }
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`A consulta Plaid Sandbox falhou: ${detail}`);
  }
  if (!data) throw new Error("O backend Plaid Sandbox retornou uma resposta vazia.");
  return data;
}

const bankAssistantUrl = import.meta.env.VITE_BANK_ASSISTANT_URL?.trim();

export const bankAssistantConfigured = Boolean(bankAssistantUrl);

export function fetchPlaidSandboxData(): Promise<PlaidSandboxResponse> {
  return invokePlaid({});
}

export function askPlaidSandbox(
  question: string,
  context?: Record<string, string>
): Promise<PlaidChatResponse> {
  return invokePlaid({ question, ...(context ?? {}) });
}

export async function askBankAssistant(
  question: string,
  accountContext?: RagAccountContext,
  options?: { simulateDelayMs?: number }
): Promise<AssistantReply> {
  if (!bankAssistantUrl) {
    const delayMs = options?.simulateDelayMs ?? 240;
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    return simulateBankRagAssistant(question, accountContext);
  }
  let response: Response;
  try {
    response = await fetch(bankAssistantUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, ...(accountContext ? { accountContext } : {}) }),
      signal: AbortSignal.timeout(15000)
    });
  } catch (error) {
    const isTimeout = error instanceof DOMException && error.name === "TimeoutError";
    throw new Error(
      isTimeout
        ? "A API do banco não respondeu dentro de 15 segundos (timeout). Tente novamente."
        : `Sem conexão com a API do banco: ${error instanceof Error ? error.message : "erro de rede"}`
    );
  }
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string"
      ? payload.message
      : `A API do banco respondeu com HTTP ${response.status}.`;
    throw new Error(message);
  }
  if (!payload || typeof payload !== "object" || !("text" in payload) || typeof payload.text !== "string") {
    throw new Error("A API do banco retornou uma resposta inválida.");
  }
  const reply = payload as { text: string; table?: unknown; ragTrace?: unknown };
  const ragTrace = reply.ragTrace && typeof reply.ragTrace === "object" && !Array.isArray(reply.ragTrace)
    ? { ...(reply.ragTrace as AssistantReply["ragTrace"] & Record<string, unknown>), mode: "live" as const }
    : undefined;
  return {
    text: reply.text,
    table: Array.isArray(reply.table)
      ? reply.table.filter((row): row is Record<string, string> =>
          typeof row === "object" && row !== null &&
          Object.values(row).every((value) => typeof value === "string"))
      : undefined,
    ...(ragTrace && typeof ragTrace.endpoint === "string" && Array.isArray(ragTrace.steps) && Array.isArray(ragTrace.citations)
      ? { ragTrace }
      : {})
  };
}
