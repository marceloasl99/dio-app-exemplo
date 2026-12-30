import { createClient } from "npm:@supabase/supabase-js@2";

interface PlaidBalance {
  available: number | null;
  current: number | null;
  limit: number | null;
  isoCurrencyCode: string | null;
  unofficialCurrencyCode: string | null;
}

interface PlaidAccount {
  accountId: string;
  name: string;
  officialName: string | null;
  type: string;
  subtype: string | null;
  mask: string | null;
  balances: PlaidBalance;
}

interface PlaidTransaction {
  transactionId: string;
  accountId: string;
  date: string;
  name: string;
  merchantName: string | null;
  amount: number;
  pending: boolean;
  category: string | null;
  isoCurrencyCode: string | null;
  unofficialCurrencyCode: string | null;
}

interface PlaidApiError {
  error_code?: string;
}

const defaultOrigins = [
  "https://marceloasl99.github.io",
  "http://localhost:5173",
  "http://127.0.0.1:5173"
];
const allowedOrigins = new Set(
  (Deno.env.get("ALLOWED_ORIGINS") ?? defaultOrigins.join(","))
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
);
const pageSize = 500;
const maximumTransactionCount = 5000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== "string" || value.length === 0) throw new Error(`A resposta Plaid não contém ${field} válido.`);
  return value;
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function optionalNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) throw new Error("A resposta Plaid contém um saldo inválido.");
  return value;
}

function parseAccount(value: unknown): PlaidAccount {
  if (!isRecord(value) || !isRecord(value.balances)) throw new Error("A resposta Plaid contém uma conta inválida.");
  return {
    accountId: requiredString(value.account_id, "account_id"),
    name: requiredString(value.name, "name"),
    officialName: optionalString(value.official_name),
    type: requiredString(value.type, "type"),
    subtype: optionalString(value.subtype),
    mask: optionalString(value.mask),
    balances: {
      available: optionalNumber(value.balances.available),
      current: optionalNumber(value.balances.current),
      limit: optionalNumber(value.balances.limit),
      isoCurrencyCode: optionalString(value.balances.iso_currency_code),
      unofficialCurrencyCode: optionalString(value.balances.unofficial_currency_code)
    }
  };
}

function parseTransaction(value: unknown): PlaidTransaction {
  if (!isRecord(value)) throw new Error("A resposta Plaid contém uma transação inválida.");
  const category = Array.isArray(value.category)
    ? value.category.filter((part): part is string => typeof part === "string").join(" / ")
    : null;
  const personalCategory = isRecord(value.personal_finance_category)
    ? optionalString(value.personal_finance_category.detailed) ?? optionalString(value.personal_finance_category.primary)
    : null;
  if (typeof value.amount !== "number" || !Number.isFinite(value.amount) || typeof value.pending !== "boolean") {
    throw new Error("A resposta Plaid contém valor ou status de transação inválido.");
  }
  return {
    transactionId: requiredString(value.transaction_id, "transaction_id"),
    accountId: requiredString(value.account_id, "account_id"),
    date: requiredString(value.date, "date"),
    name: requiredString(value.name, "name"),
    merchantName: optionalString(value.merchant_name),
    amount: value.amount,
    pending: value.pending,
    category: personalCategory ?? category,
    isoCurrencyCode: optionalString(value.iso_currency_code),
    unofficialCurrencyCode: optionalString(value.unofficial_currency_code)
  };
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function plaidPost(
  path: string,
  payload: Record<string, unknown>
): Promise<unknown> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`https://sandbox.plaid.com${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    let responseBody: unknown;
    try {
      responseBody = await response.json();
    } catch {
      throw new Error("A Plaid Sandbox retornou uma resposta inválida.");
    }
    if (response.ok) return responseBody;

    const errorCode = isRecord(responseBody) && typeof responseBody.error_code === "string"
      ? responseBody.error_code
      : null;
    if (errorCode === "PRODUCT_NOT_READY" && attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 750 * (attempt + 1)));
      continue;
    }
    const errorMessage = errorCode === "UNKNOWN_FIELDS" && isRecord(responseBody)
      ? optionalString(responseBody.error_message)
      : null;
    throw new Error(errorCode
      ? `A Plaid Sandbox respondeu em ${path} com ${errorCode}${errorMessage ? `: ${errorMessage}` : "."}`
      : `A Plaid Sandbox respondeu em ${path} com HTTP ${response.status}.`);
  }
  throw new Error("A Plaid Sandbox ainda não preparou as transações. Tente novamente em instantes.");
}

async function createSandboxAccessToken(clientId: string, secret: string): Promise<string> {
  const publicTokenResponse = await plaidPost("/sandbox/public_token/create", {
    client_id: clientId,
    secret,
    institution_id: "ins_109508",
    initial_products: ["transactions"]
  });
  if (!isRecord(publicTokenResponse)) {
    throw new Error("A Plaid Sandbox não retornou um public token válido.");
  }

  const exchangeResponse = await plaidPost("/item/public_token/exchange", {
    client_id: clientId,
    secret,
    public_token: requiredString(publicTokenResponse.public_token, "public_token")
  });
  if (!isRecord(exchangeResponse)) {
    throw new Error("A Plaid Sandbox não retornou um access token válido.");
  }
  return requiredString(exchangeResponse.access_token, "access_token");
}

function parseAccountsResponse(value: unknown): PlaidAccount[] {
  if (!isRecord(value) || !Array.isArray(value.accounts)) throw new Error("A API Plaid não retornou uma lista de contas válida.");
  return value.accounts.map(parseAccount);
}

function parseTransactionsPage(value: unknown): { transactions: PlaidTransaction[]; total: number } {
  if (!isRecord(value) || !Array.isArray(value.transactions) || typeof value.total_transactions !== "number") {
    throw new Error("A API Plaid não retornou uma página de transações válida.");
  }
  return {
    transactions: value.transactions.map(parseTransaction),
    total: value.total_transactions
  };
}

function corsHeaders(origin: string): HeadersInit {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin"
  };
}

function jsonResponse(body: unknown, status: number, origin: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(origin),
      "Cache-Control": "no-store",
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

Deno.serve(async (request: Request): Promise<Response> => {
  const origin = request.headers.get("origin") ?? "";
  if (!allowedOrigins.has(origin)) {
    return new Response(JSON.stringify({ message: "Origem não autorizada." }), {
      status: 403,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(origin) });
  if (request.method !== "POST") return jsonResponse({ message: "Método não permitido." }, 405, origin);

  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) {
    return jsonResponse({ message: "A sessão de demonstração é obrigatória." }, 401, origin);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonResponse({ message: "A autenticação do backend Supabase não está configurada." }, 503, origin);
  }

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: authorization } }
  });
  const { data: authData, error: authError } = await authClient.auth.getUser();
  if (authError || !authData.user) {
    return jsonResponse({ message: "A sessão expirou. Atualize a página e tente novamente." }, 401, origin);
  }

  const clientId = Deno.env.get("PLAID_CLIENT_ID");
  const secret = Deno.env.get("PLAID_SECRET");
  if (!clientId || !secret) {
    return jsonResponse({ message: "Configure PLAID_CLIENT_ID e PLAID_SECRET nos segredos da Edge Function." }, 503, origin);
  }

  try {
    const now = new Date();
    const start = new Date(now);
    start.setUTCDate(start.getUTCDate() - 89);
    const periodStart = isoDate(start);
    const periodEnd = isoDate(now);
    const accessToken = await createSandboxAccessToken(clientId, secret);
    const credentials = { client_id: clientId, secret, access_token: accessToken };
    const accountResponse = await plaidPost("/accounts/get", credentials);
    const accounts = parseAccountsResponse(accountResponse);

    const transactions: PlaidTransaction[] = [];
    let offset = 0;
    let total = 0;
    do {
      const pageResponse = await plaidPost("/transactions/get", {
        ...credentials,
        start_date: periodStart,
        end_date: periodEnd,
        options: {
          count: pageSize,
          offset
        }
      });
      const page = parseTransactionsPage(pageResponse);
      total = page.total;
      transactions.push(...page.transactions);
      offset += page.transactions.length;
      if (transactions.length > maximumTransactionCount) {
        return jsonResponse({ message: "O resultado excede o limite de segurança desta demonstração." }, 413, origin);
      }
      if (page.transactions.length === 0 && offset < total) {
        throw new Error("A paginação da API Plaid não avançou; a consulta foi interrompida.");
      }
    } while (offset < total);

    return jsonResponse({
      source: "Plaid Sandbox",
      periodStart,
      periodEnd,
      queriedAt: new Date().toISOString(),
      totalTransactions: transactions.length,
      accounts,
      transactions
    }, 200, origin);
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "Não foi possível consultar a Plaid Sandbox.";
    return jsonResponse({ message }, 502, origin);
  }
});
