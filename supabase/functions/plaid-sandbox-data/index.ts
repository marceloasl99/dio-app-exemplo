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

interface PlaidItemTokens {
  accessToken: string;
  itemId: string;
}

interface DateRange {
  start: string;
  end: string;
}

interface CategoryTarget {
  label: string;
  prefix: string;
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

const plaidRequestTimeoutMs = 20000;
const plaidTotalDeadlineMs = 45000;

async function plaidPost(
  path: string,
  payload: Record<string, unknown>
): Promise<unknown> {
  const startedAt = Date.now();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), plaidRequestTimeoutMs);
    let response: Response;
    try {
      response = await fetch(`https://sandbox.plaid.com${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: controller.signal
      });
    } catch (error) {
      clearTimeout(timeout);
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new Error(`A Plaid Sandbox não respondeu em ${path} dentro de ${Math.round(plaidRequestTimeoutMs / 1000)}s. Tente novamente em instantes.`);
      }
      throw new Error(`Não foi possível conectar à Plaid Sandbox em ${path}: ${error instanceof Error ? error.message : "erro de rede"}`);
    }
    clearTimeout(timeout);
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
    const withinDeadline = Date.now() - startedAt < plaidTotalDeadlineMs;
    if (errorCode === "PRODUCT_NOT_READY" && attempt < 2 && withinDeadline) {
      await new Promise((resolve) => setTimeout(resolve, 750 * (attempt + 1)));
      continue;
    }
    if (errorCode === "PRODUCT_NOT_READY") {
      throw new Error("A Plaid Sandbox ainda não preparou as transações. Tente novamente em alguns segundos.");
    }
    const errorMessage = errorCode === "UNKNOWN_FIELDS" && isRecord(responseBody)
      ? optionalString(responseBody.error_message)
      : null;
    throw new Error(errorCode
      ? `A Plaid Sandbox respondeu em ${path} com ${errorCode}${errorMessage ? `: ${errorMessage}` : "."}`
      : `A Plaid Sandbox respondeu em ${path} com HTTP ${response.status}.`);
  }
  throw new Error("A consulta à Plaid Sandbox excedeu o tempo limite. Tente novamente em instantes.");
}

async function createSandboxItem(clientId: string, secret: string): Promise<PlaidItemTokens> {
  const publicTokenResponse = await plaidPost("/sandbox/public_token/create", {
    client_id: clientId,
    secret,
    institution_id: "ins_109508",
    initial_products: ["transactions"],
    options: {
      transactions: {
        days_requested: 730
      }
    }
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
  return {
    accessToken: requiredString(exchangeResponse.access_token, "access_token"),
    itemId: requiredString(exchangeResponse.item_id, "item_id")
  };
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

function createSupabaseAdminClient(supabaseUrl: string) {
  const rawSecretKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  let secretKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!secretKey && rawSecretKeys) {
    let secretKeys: unknown;
    try {
      secretKeys = JSON.parse(rawSecretKeys);
    } catch {
      throw new Error("A configuração das chaves administrativas do Supabase é inválida.");
    }
    if (isRecord(secretKeys) && typeof secretKeys.default === "string") {
      secretKey = secretKeys.default;
    }
  }
  if (!secretKey) {
    throw new Error("A chave administrativa padrão do Supabase não está configurada.");
  }
  return createClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });
}

async function getOrCreateAccessToken(
  adminClient: ReturnType<typeof createClient>,
  userId: string,
  clientId: string,
  secret: string
): Promise<string> {
  const { data: savedItem, error: lookupError } = await adminClient
    .from("plaid_items")
    .select("access_token, created_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (lookupError) {
    throw new Error("Não foi possível carregar a conexão Sandbox deste usuário. Confirme se as migrations do Supabase foram aplicadas.");
  }

  const itemAge = savedItem?.created_at
    ? Date.now() - new Date(savedItem.created_at).getTime()
    : Number.POSITIVE_INFINITY;
  const refreshBeforeExpiry = 25 * 24 * 60 * 60 * 1000;
  if (savedItem?.access_token && itemAge < refreshBeforeExpiry) return savedItem.access_token;

  const newItem = await createSandboxItem(clientId, secret);
  const now = new Date().toISOString();
  const { error: saveError } = await adminClient
    .from("plaid_items")
    .upsert({
      user_id: userId,
      item_id: newItem.itemId,
      access_token: newItem.accessToken,
      created_at: now,
      updated_at: now
    }, { onConflict: "user_id" });
  if (saveError) {
    const { data: concurrentItem, error: retryError } = await adminClient
      .from("plaid_items")
      .select("item_id, access_token, created_at")
      .eq("user_id", userId)
      .maybeSingle();
    const concurrentItemAge = concurrentItem?.created_at
      ? Date.now() - new Date(concurrentItem.created_at).getTime()
      : Number.POSITIVE_INFINITY;
    if (
      retryError ||
      !concurrentItem?.access_token ||
      concurrentItem.item_id === savedItem?.item_id ||
      concurrentItemAge >= refreshBeforeExpiry
    ) {
      throw new Error("Não foi possível salvar a conexão Sandbox com segurança.");
    }
    return concurrentItem.access_token;
  }
  return newItem.accessToken;
}

function normalizeText(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function resolveDateRange(question: string, now: Date): DateRange {
  const normalized = normalizeText(question);
  const end = isoDate(now);
  if (normalized.includes("ano passado")) {
    const previousYear = now.getUTCFullYear() - 1;
    return { start: `${previousYear}-01-01`, end: `${previousYear}-12-31` };
  }

  const year = normalized.match(/\b20\d{2}\b/)?.[0];
  if (year && !normalized.includes("meses") && !normalized.includes("ultimo ano")) {
    return {
      start: `${year}-01-01`,
      end: year === String(now.getUTCFullYear()) ? end : `${year}-12-31`
    };
  }

  const days = normalized.includes("24 meses") || normalized.includes("2 anos") || normalized.includes("dois anos")
    ? 730
    : normalized.includes("12 meses") || normalized.includes("ultimo ano")
      ? 365
      : 90;
  const start = new Date(now);
  start.setUTCDate(start.getUTCDate() - days + 1);
  return { start: isoDate(start), end };
}

function categoryFromQuestion(question: string): CategoryTarget | null {
  const normalized = normalizeText(question);
  if (normalized.includes("transport")) return { label: "Transporte", prefix: "TRANSPORTATION" };
  if (normalized.includes("aliment") || normalized.includes("comida")) {
    return { label: "Alimentação", prefix: "FOOD_AND_DRINK" };
  }
  return null;
}

function categoryMatches(transaction: PlaidTransaction, target: CategoryTarget): boolean {
  return (transaction.category ?? "").toUpperCase().includes(target.prefix);
}

const ACCOUNT_KEYWORDS: Array<{ keywords: string[]; subtypes: string[]; types: string[] }> = [
  { keywords: ["poupanca", "poupança"], subtypes: ["savings"], types: [] },
  { keywords: ["corrente", "debito", "débito", "checking"], subtypes: ["checking"], types: [] },
  { keywords: ["cartao", "cartão", "credito", "crédito", "credit"], subtypes: ["credit card"], types: ["credit"] },
  { keywords: ["invest", "brokerage"], subtypes: ["brokerage", "ira"], types: [] },
  { keywords: ["cd", "deposito", "depósito"], subtypes: ["cd"], types: [] }
];

function accountMatchesKeywords(account: PlaidAccount, normalizedQuestion: string): boolean {
  const subtype = normalizeText(account.subtype ?? "");
  const type = normalizeText(account.type);
  const name = normalizeText(`${account.name} ${account.officialName ?? ""}`);
  const mask = account.mask ?? "";

  if (mask.length >= 4 && normalizedQuestion.includes(mask)) return true;

  for (const rule of ACCOUNT_KEYWORDS) {
    if (!rule.keywords.some((keyword) => normalizedQuestion.includes(normalizeText(keyword)))) continue;
    if (rule.subtypes.some((entry) => subtype === normalizeText(entry)) ||
        rule.types.some((entry) => type === normalizeText(entry))) {
      return true;
    }
  }

  const candidates = [name, subtype, type].filter((candidate) => candidate.length > 2);
  return candidates.some((candidate) => normalizedQuestion.includes(candidate));
}

function resolveAccountTarget(question: string, accounts: PlaidAccount[]): PlaidAccount | null {
  const normalized = normalizeText(question);
  const matches = accounts.filter((account) => accountMatchesKeywords(account, normalized));
  return matches.length === 1 ? matches[0] : null;
}

function accountLabel(account: PlaidAccount): string {
  const mask = account.mask ? ` final ${account.mask}` : "";
  return `${account.name}${mask}`;
}

function isConsumptionTransaction(transaction: PlaidTransaction): boolean {
  return !/TRANSFER|LOAN_PAYMENT|CREDIT_CARD_PAYMENT/i.test(transaction.category ?? "");
}

function formatPlaidMoney(amount: number, currency: string | null): string {
  if (currency && /^[A-Z]{3}$/.test(currency)) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(amount);
  }
  return `${amount.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${currency ? ` ${currency}` : ""}`;
}

function formatDateLabel(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
}

async function fetchTransactions(
  credentials: Record<string, string>,
  period: DateRange
): Promise<PlaidTransaction[]> {
  const transactions: PlaidTransaction[] = [];
  let offset = 0;
  let total = 0;
  do {
    const response = await plaidPost("/transactions/get", {
      ...credentials,
      start_date: period.start,
      end_date: period.end,
      options: { count: pageSize, offset }
    });
    const page = parseTransactionsPage(response);
    total = page.total;
    transactions.push(...page.transactions);
    offset += page.transactions.length;
    if (transactions.length > maximumTransactionCount) {
      throw new Error("O resultado excede o limite de segurança desta demonstração.");
    }
    if (page.transactions.length === 0 && offset < total) {
      throw new Error("A paginação da API Plaid não avançou; a consulta foi interrompida.");
    }
  } while (offset < total);
  return transactions;
}

const statementLimit = 50;

function answerSpendingPatterns(
  transactions: PlaidTransaction[],
  periodLabel: string,
  scopeLabel: string
): { text: string; table?: Array<Record<string, string>> } {
  const confirmed = transactions.filter((transaction) =>
    !transaction.pending &&
    transaction.amount > 0 &&
    isConsumptionTransaction(transaction)
  );
  if (!confirmed.length) {
    return {
      text: `Plaid Sandbox: não encontrei saídas confirmadas de consumo${scopeLabel} no período ${periodLabel}. As ${transactions.length} transações analisadas não têm registros confirmados que caracterizem um padrão de gasto.`
    };
  }

  const byCurrency = new Map<string, PlaidTransaction[]>();
  for (const transaction of confirmed) {
    const currency = transaction.isoCurrencyCode ?? transaction.unofficialCurrencyCode ?? "Não informada";
    const rows = byCurrency.get(currency) ?? [];
    rows.push(transaction);
    byCurrency.set(currency, rows);
  }

  const patterns: Array<{
    position: number;
    currency: string;
    category: string;
    outflows: number;
    count: number;
    share: number;
    merchants: string[];
  }> = [];
  for (const [currency, rows] of byCurrency) {
    const totalOutflows = rows.reduce((sum, transaction) => sum + transaction.amount, 0);
    const grouped = new Map<string, PlaidTransaction[]>();
    for (const transaction of rows) {
      const category = transaction.category ?? "Não informada";
      const entries = grouped.get(category) ?? [];
      entries.push(transaction);
      grouped.set(category, entries);
    }
    [...grouped.entries()]
      .map(([category, entries]) => ({
        category,
        outflows: entries.reduce((sum, transaction) => sum + transaction.amount, 0),
        count: entries.length,
        merchants: [...new Set(entries.map((transaction) => transaction.merchantName ?? transaction.name))]
          .sort()
          .slice(0, 3)
      }))
      .sort((left, right) => right.outflows - left.outflows)
      .slice(0, 3)
      .forEach((entry, index) => {
        patterns.push({
          position: index + 1,
          currency,
          category: entry.category,
          outflows: entry.outflows,
          count: entry.count,
          share: totalOutflows > 0 ? entry.outflows / totalOutflows : 0,
          merchants: entry.merchants
        });
      });
  }
  patterns.sort((left, right) => right.outflows - left.outflows);
  patterns.forEach((pattern, index) => {
    pattern.position = index + 1;
  });

  const evidence = patterns
    .slice(0, 3)
    .map((pattern) =>
      `${pattern.position}º ${pattern.category} (${formatPlaidMoney(pattern.outflows, pattern.currency)}, ` +
      `${pattern.count} registro(s), ${Math.round(pattern.share * 100)}% das saídas em ${pattern.currency}` +
      `${pattern.merchants.length ? `; exemplos: ${pattern.merchants.join(", ")}` : ""})`
    )
    .join("; ");

  return {
    text: `Plaid Sandbox: três padrões de gasto${scopeLabel} entre ${periodLabel}, calculados só com saídas confirmadas de consumo (transferências e pagamentos de dívida excluídos; pendências à parte). ${evidence}. Moedas não são convertidas.`,
    table: patterns.slice(0, 9).map((pattern) => ({
      Posição: `${pattern.position}º`,
      Categoria: pattern.category,
      Moeda: pattern.currency,
      "Saídas confirmadas": formatPlaidMoney(pattern.outflows, pattern.currency),
      "Participação": `${Math.round(pattern.share * 100)}%`,
      Registros: String(pattern.count),
      "Principais estabelecimentos": pattern.merchants.join(", ") || "Não informado"
    }))
  };
}

function answerPlaidQuestion(
  question: string,
  accounts: PlaidAccount[],
  transactions: PlaidTransaction[],
  period: DateRange
): { text: string; table?: Array<Record<string, string>> } {
  const normalized = normalizeText(question);
  const periodLabel = `${formatDateLabel(period.start)} a ${formatDateLabel(period.end)}`;
  const accountsById = new Map(accounts.map((account) => [account.accountId, account.name]));
  const accountTarget = resolveAccountTarget(question, accounts);
  const scopedTransactions = accountTarget
    ? transactions.filter((transaction) => transaction.accountId === accountTarget.accountId)
    : transactions;
  const scopeLabel = accountTarget ? ` na conta ${accountLabel(accountTarget)}` : "";

  if (normalized.includes("conta") || normalized.includes("saldo")) {
    return {
      text: `Plaid Sandbox: consultei ${accounts.length} contas no período de referência ${periodLabel}. Estes são dados sintéticos de teste, não uma conexão bancária real.`,
      table: accounts.map((account) => ({
        Conta: account.name,
        Tipo: `${account.type}${account.subtype ? ` / ${account.subtype}` : ""}`,
        Saldo: formatPlaidMoney(account.balances.current ?? 0, account.balances.isoCurrencyCode),
        Disponível: account.balances.available === null
          ? "Não informado"
          : formatPlaidMoney(account.balances.available, account.balances.isoCurrencyCode),
        Moeda: account.balances.isoCurrencyCode ?? account.balances.unofficialCurrencyCode ?? "Não informada"
      }))
    };
  }

  const wantsStatement = normalized.includes("extrato") || normalized.includes("listar") ||
    (normalized.includes("transac") && !normalized.includes("ultima") && !normalized.includes("ultimas"));
  if (wantsStatement) {
    const sorted = [...scopedTransactions]
      .sort((left, right) => right.date.localeCompare(left.date) || right.transactionId.localeCompare(left.transactionId));
    const shown = sorted.slice(0, statementLimit);
    const pendingCount = scopedTransactions.filter((transaction) => transaction.pending).length;
    return {
      text: `Plaid Sandbox: extrato${scopeLabel} entre ${periodLabel}; ${scopedTransactions.length} transações encontradas${accountTarget ? "" : " em todas as contas"}, ${pendingCount} pendente(s). Exibindo as ${shown.length} mais recentes${sorted.length > statementLimit ? ` de ${sorted.length}` : ""}; pendências estão identificadas e não compõem os totais.`,
      table: shown.map((transaction) => ({
        Data: transaction.date,
        Descrição: transaction.merchantName ?? transaction.name,
        Conta: accountsById.get(transaction.accountId) ?? "Conta",
        Categoria: transaction.category ?? "Não informada",
        Situação: transaction.pending ? "Pendente" : "Confirmada",
        Valor: `${transaction.amount > 0 ? "−" : "+"}${formatPlaidMoney(Math.abs(transaction.amount), transaction.isoCurrencyCode ?? transaction.unofficialCurrencyCode)}`
      }))
    };
  }

  if (normalized.includes("ultima") || normalized.includes("ultimas") || normalized.includes("transac")) {
    const latest = [...scopedTransactions]
      .sort((left, right) => right.date.localeCompare(left.date) || right.transactionId.localeCompare(left.transactionId))
      .slice(0, 5);
    return {
      text: `Plaid Sandbox: analisei ${scopedTransactions.length} transações${scopeLabel} no período ${periodLabel}; abaixo estão as cinco mais recentes. Pendências estão identificadas e não compõem os totais.`,
      table: latest.map((transaction) => ({
        Data: transaction.date,
        Descrição: transaction.merchantName ?? transaction.name,
        Conta: accountsById.get(transaction.accountId) ?? "Conta",
        Categoria: transaction.category ?? "Não informada",
        Situação: transaction.pending ? "Pendente" : "Confirmada",
        Valor: `${transaction.amount > 0 ? "−" : "+"}${formatPlaidMoney(Math.abs(transaction.amount), transaction.isoCurrencyCode ?? transaction.unofficialCurrencyCode)}`
      }))
    };
  }

  const asksPatterns = /padroes?|principais|maiores|top\b|onde (eu )?(mais )?gast|como (eu )?(estou )?gast|resumo dos meus gastos/.test(normalized);
  if (asksPatterns) {
    return answerSpendingPatterns(scopedTransactions, periodLabel, scopeLabel);
  }

  const target = categoryFromQuestion(question);
  const asksCategorySummary = normalized.includes("categoria");
  if (!target && !asksCategorySummary) {
    return {
      text: "Ainda não consigo responder essa pergunta usando a API. Tente consultar saldos, o extrato de uma conta, as cinco últimas transações, os três maiores padrões de gasto, gastos com transporte/alimentação ou um resumo por categoria."
    };
  }

  const matching = scopedTransactions.filter((transaction) =>
    !transaction.pending &&
    transaction.amount !== 0 &&
    (target
      ? categoryMatches(transaction, target)
      : Boolean(transaction.category) && isConsumptionTransaction(transaction))
  );
  const pendingMatches = scopedTransactions.filter((transaction) =>
    transaction.pending &&
    (target ? categoryMatches(transaction, target) : Boolean(transaction.category))
  );
  const currencies = [...new Set(matching.map((transaction) =>
    transaction.isoCurrencyCode ?? transaction.unofficialCurrencyCode ?? "Não informada"
  ))];
  const title = target?.label ?? "Todas as categorias";

  if (asksCategorySummary && !target) {
    const grouped = new Map<string, { outflows: number; credits: number; count: number }>();
    for (const transaction of matching) {
      const currency = transaction.isoCurrencyCode ?? transaction.unofficialCurrencyCode ?? "Não informada";
      const key = `${transaction.category ?? "Não informada"}|${currency}`;
      const current = grouped.get(key) ?? { outflows: 0, credits: 0, count: 0 };
      if (transaction.amount > 0) current.outflows += transaction.amount;
      else current.credits += Math.abs(transaction.amount);
      current.count += 1;
      grouped.set(key, current);
    }
    const table = [...grouped.entries()]
      .map(([key, values]) => {
        const [category, currency] = key.split("|");
        return {
          category,
          currency,
          ...values,
          net: values.outflows - values.credits
        };
      })
      .sort((left, right) => right.net - left.net)
      .slice(0, 10)
      .map((entry) => ({
        Categoria: entry.category,
        Moeda: entry.currency,
        "Saídas confirmadas": formatPlaidMoney(entry.outflows, entry.currency),
        "Créditos/devoluções": formatPlaidMoney(entry.credits, entry.currency),
        "Gasto líquido": formatPlaidMoney(entry.net, entry.currency),
        Registros: String(entry.count)
      }));
    return {
      text: `Plaid Sandbox: resumo por categoria${scopeLabel} entre ${periodLabel}; ${scopedTransactions.length} transações analisadas, ${matching.length} confirmadas incluídas e ${pendingMatches.length} pendentes excluídas. Valores permanecem separados por moeda.`,
      table
    };
  }

  const table = currencies.map((currency) => {
    const rows = matching.filter((transaction) =>
      (transaction.isoCurrencyCode ?? transaction.unofficialCurrencyCode ?? "Não informada") === currency
    );
    const outflows = rows.filter((transaction) => transaction.amount > 0)
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const credits = rows.filter((transaction) => transaction.amount < 0)
      .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);
    return {
      Moeda: currency,
      "Saídas confirmadas": formatPlaidMoney(outflows, currency),
      "Créditos/devoluções": formatPlaidMoney(credits, currency),
      "Gasto líquido": formatPlaidMoney(outflows - credits, currency),
      Registros: String(rows.length)
    };
  });
  return {
    text: `Plaid Sandbox: gastos em ${title}${scopeLabel} entre ${periodLabel}; analisei ${scopedTransactions.length} transações disponíveis no período, incluí ${matching.length} registros confirmados dessa categoria e excluí ${pendingMatches.length} pendentes. Créditos/devoluções são mostrados separadamente; moedas não são convertidas. Categorias ausentes não entram no total.`,
    table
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
    let requestBody: unknown;
    try {
      requestBody = await request.json();
    } catch {
      return jsonResponse({ message: "O corpo da solicitação deve ser JSON válido." }, 400, origin);
    }
    if (!isRecord(requestBody)) {
      return jsonResponse({ message: "O corpo da solicitação deve ser um objeto JSON." }, 400, origin);
    }
    if (requestBody.question !== undefined && typeof requestBody.question !== "string") {
      return jsonResponse({ message: "A pergunta deve ser enviada como texto." }, 400, origin);
    }
    const question = typeof requestBody.question === "string" ? requestBody.question.trim() : "";
    if (question.length > 500) {
      return jsonResponse({ message: "A pergunta deve ter no máximo 500 caracteres." }, 400, origin);
    }

    const now = new Date();
    const period = resolveDateRange(question, now);
    const adminClient = createSupabaseAdminClient(supabaseUrl);
    const accessToken = await getOrCreateAccessToken(adminClient, authData.user.id, clientId, secret);
    const credentials = { client_id: clientId, secret, access_token: accessToken };
    const accountResponse = await plaidPost("/accounts/get", credentials);
    const accounts = parseAccountsResponse(accountResponse);
    const normalizedQuestion = normalizeText(question);
    const accountsOnly = question.length > 0 &&
      (normalizedQuestion.includes("conta") || normalizedQuestion.includes("saldo")) &&
      !["extrato", "transac", "gast", "padrao", "categoria", "aliment", "transport", "movimenta", "listar", "resum", "ultim"]
        .some((keyword) => normalizedQuestion.includes(keyword));
    const transactions = accountsOnly
      ? []
      : await fetchTransactions(credentials, period);
    const queriedAt = new Date().toISOString();

    if (question) {
      const answer = answerPlaidQuestion(question, accounts, transactions, period);
      return jsonResponse({
        source: "Plaid Sandbox",
        periodStart: period.start,
        periodEnd: period.end,
        queriedAt,
        totalTransactions: transactions.length,
        text: answer.text,
        table: answer.table ?? []
      }, 200, origin);
    }

    return jsonResponse({
      source: "Plaid Sandbox",
      periodStart: period.start,
      periodEnd: period.end,
      queriedAt,
      totalTransactions: transactions.length,
      accounts,
      transactions
    }, 200, origin);
  } catch (error) {
    const message = error instanceof Error
      ? error.message
      : "Não foi possível consultar a Plaid Sandbox.";
    return jsonResponse({ message }, message.includes("limite de segurança") ? 413 : 502, origin);
  }
});
