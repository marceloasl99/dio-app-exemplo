import { createClient } from "@supabase/supabase-js";
import type { PlaidChatResponse, PlaidSandboxResponse } from "../plaid/types";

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

async function invokePlaid<T>(body: Record<string, string>): Promise<T> {
  if (!supabaseClient) {
    throw new Error("Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY para habilitar a consulta Sandbox.");
  }

  const { data: sessionData, error: sessionError } = await supabaseClient.auth.getSession();
  if (sessionError) throw new Error(`Não foi possível iniciar a sessão de teste: ${sessionError.message}`);

  if (!sessionData.session) {
    const { error } = await supabaseClient.auth.signInAnonymously();
    if (error) {
      throw new Error(`Não foi possível criar a sessão anônima. Habilite Anonymous Sign-Ins no Supabase: ${error.message}`);
    }
  }

  const { data, error } = await supabaseClient.functions.invoke<T>("plaid-sandbox-data", {
    body
  });
  if (error) {
    const context = "context" in error ? error.context : null;
    if (context instanceof Response) {
      const payload: unknown = await context.clone().json().catch(() => null);
      if (payload && typeof payload === "object" && "message" in payload && typeof payload.message === "string") {
        throw new Error(payload.message);
      }
    }
    throw new Error(`A consulta Plaid Sandbox falhou: ${error.message}`);
  }
  if (!data) throw new Error("O backend Plaid Sandbox retornou uma resposta vazia.");
  return data;
}

const bankAssistantUrl = import.meta.env.VITE_BANK_ASSISTANT_URL?.trim();

export const bankAssistantConfigured = Boolean(bankAssistantUrl);

export function fetchPlaidSandboxData(): Promise<PlaidSandboxResponse> {
  return invokePlaid({});
}

export function askPlaidSandbox(question: string): Promise<PlaidChatResponse> {
  return invokePlaid({ question });
}

interface BankAssistantReply {
  text: string;
  table?: Array<Record<string, string>>;
}

export async function askBankAssistant(question: string): Promise<BankAssistantReply> {
  if (!bankAssistantUrl) {
    throw new Error(
      "A API própria do banco ainda não está configurada. Defina VITE_BANK_ASSISTANT_URL com o endereço da sua API de assistente (RAG) para habilitar esta fonte."
    );
  }
  const response = await fetch(bankAssistantUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question })
  });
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
  const reply = payload as { text: string; table?: unknown };
  return {
    text: reply.text,
    table: Array.isArray(reply.table)
      ? reply.table.filter((row): row is Record<string, string> =>
          typeof row === "object" && row !== null &&
          Object.values(row).every((value) => typeof value === "string"))
      : undefined
  };
}
