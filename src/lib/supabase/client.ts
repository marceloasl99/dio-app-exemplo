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

export function fetchPlaidSandboxData(): Promise<PlaidSandboxResponse> {
  return invokePlaid({});
}

export function askPlaidSandbox(question: string): Promise<PlaidChatResponse> {
  return invokePlaid({ question });
}
