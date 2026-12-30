import type {
  AssistantReply,
  ChatHighlight,
  Currency,
  CurrencyTotals,
  FinanceDataset,
  FinanceFilters,
  RagAccountContext,
  Transaction
} from "./types";
import { formatDate, formatMoney, monthName } from "./formatting";

export const DEFAULT_FILTERS: FinanceFilters = {
  month: "all",
  period: "all",
  dateFrom: "",
  dateTo: "",
  category: "all",
  accountId: "all",
  currency: "all",
  status: "all",
  search: ""
};

const CURRENCIES: Currency[] = ["BRL", "USD", "EUR"];

function monthKeysBetween(startMonth: string, endMonth: string): string[] {
  const [startYear, startNumber] = startMonth.split("-").map(Number);
  const [endYear, endNumber] = endMonth.split("-").map(Number);
  const months: string[] = [];
  let year = startYear;
  let month = startNumber;
  while (year < endYear || (year === endYear && month <= endNumber)) {
    months.push(`${year}-${String(month).padStart(2, "0")}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

export function periodMonths(period: FinanceFilters["period"], dataset: FinanceDataset): Set<string> | null {
  const end = dataset.metadata.periodEnd.slice(0, 7);
  if (period === "all") return null;
  if (period === "current") return new Set([end]);
  if (period === "year") return new Set(monthKeysBetween(`${end.slice(0, 4)}-01`, end));
  const count = period === "last3" ? 3 : 12;
  const [year, month] = end.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - count, 1));
  const startKey = `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, "0")}`;
  return new Set(monthKeysBetween(startKey, end));
}
const MONTHS: Record<string, string> = {
  janeiro: "01", fevereiro: "02", março: "03", abril: "04",
  maio: "05", junho: "06", julho: "07", agosto: "08",
  setembro: "09", outubro: "10", novembro: "11", dezembro: "12"
};

export function filterTransactions(
  dataset: FinanceDataset,
  filters: FinanceFilters
): Transaction[] {
  const search = filters.search.trim().toLocaleLowerCase("pt-BR");
  const allowedMonths = periodMonths(filters.period, dataset);
  return dataset.transactions.filter((transaction) => {
    const monthKey = transaction.date.slice(0, 7);
    const matchesMonth = filters.month === "all" || transaction.date.startsWith(filters.month);
    const matchesPeriod = !allowedMonths || allowedMonths.has(monthKey);
    const matchesDateFrom = !filters.dateFrom || transaction.date >= filters.dateFrom;
    const matchesDateTo = !filters.dateTo || transaction.date <= filters.dateTo;
    const matchesCategory = filters.category === "all" || transaction.category === filters.category;
    const matchesAccount = filters.accountId === "all" || transaction.accountId === filters.accountId;
    const matchesCurrency = filters.currency === "all" || transaction.currency === filters.currency;
    const matchesStatus = filters.status === "all" ||
      (filters.status === "pending" ? transaction.pending : !transaction.pending);
    const matchesSearch = !search ||
      `${transaction.description} ${transaction.category}`.toLocaleLowerCase("pt-BR").includes(search);
    return (
      matchesMonth &&
      matchesPeriod &&
      matchesDateFrom &&
      matchesDateTo &&
      matchesCategory &&
      matchesAccount &&
      matchesCurrency &&
      matchesStatus &&
      matchesSearch
    );
  });
}

export function summarizeTransactions(transactions: Transaction[]): CurrencyTotals[] {
  return CURRENCIES.map((currency) => {
    const rows = transactions.filter((transaction) => transaction.currency === currency);
    const confirmed = rows.filter((transaction) => !transaction.pending);
    const pending = rows.filter((transaction) => transaction.pending);
    return {
      currency,
      inflowsCents: confirmed.filter((transaction) => transaction.amountCents < 0)
        .reduce((sum, transaction) => sum + Math.abs(transaction.amountCents), 0),
      outflowsCents: confirmed.filter((transaction) => transaction.amountCents > 0)
        .reduce((sum, transaction) => sum + transaction.amountCents, 0),
      expenseCents: confirmed.filter((transaction) =>
        transaction.movementType === "expense" && transaction.amountCents > 0
      ).reduce((sum, transaction) => sum + transaction.amountCents, 0),
      internalTransferCents: confirmed.filter((transaction) =>
        transaction.movementType === "internal_transfer"
      ).reduce((sum, transaction) => sum + Math.abs(transaction.amountCents), 0),
      debtPaymentCents: confirmed.filter((transaction) =>
        transaction.movementType === "debt_payment" && transaction.amountCents > 0
      ).reduce((sum, transaction) => sum + transaction.amountCents, 0),
      pendingInflowsCents: pending.filter((transaction) => transaction.amountCents < 0)
        .reduce((sum, transaction) => sum + Math.abs(transaction.amountCents), 0),
      pendingOutflowsCents: pending.filter((transaction) => transaction.amountCents > 0)
        .reduce((sum, transaction) => sum + transaction.amountCents, 0),
      confirmedCount: confirmed.length,
      pendingCount: pending.length
    };
  }).filter((totals) => totals.confirmedCount || totals.pendingCount);
}

export function topCategories(transactions: Transaction[], currency: Currency) {
  const totals = new Map<string, { amountCents: number; count: number }>();
  transactions
    .filter((transaction) =>
      !transaction.pending &&
      transaction.currency === currency &&
      transaction.movementType === "expense" &&
      transaction.amountCents > 0
    )
    .forEach((transaction) => {
      const current = totals.get(transaction.category) ?? { amountCents: 0, count: 0 };
      current.amountCents += transaction.amountCents;
      current.count += 1;
      totals.set(transaction.category, current);
    });
  return [...totals.entries()]
    .map(([category, value]) => ({ category, ...value }))
    .sort((a, b) => b.amountCents - a.amountCents);
}

export function latestTransactions(transactions: Transaction[], limit = 5): Transaction[] {
  return [...transactions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id))
    .slice(0, limit);
}

function monthsBetween(startMonth: string, endMonth: string): string[] {
  const [startYear, startNumber] = startMonth.split("-").map(Number);
  const [endYear, endNumber] = endMonth.split("-").map(Number);
  const months: string[] = [];
  let year = startYear;
  let month = startNumber;
  while (year < endYear || (year === endYear && month <= endNumber)) {
    months.push(`${year}-${String(month).padStart(2, "0")}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

export function transactionsByMonth(transactions: Transaction[], currency: Currency) {
  if (!transactions.length) return [];
  const transactionMonths = transactions.map((transaction) => transaction.date.slice(0, 7)).sort();
  return monthsBetween(transactionMonths[0], transactionMonths[transactionMonths.length - 1]).map((month) => {
    const matching = transactions.filter((transaction) =>
      transaction.date.startsWith(month) &&
      transaction.currency === currency &&
      !transaction.pending
    );
    return {
      month,
      inflowsCents: matching.filter((transaction) => transaction.amountCents < 0)
        .reduce((sum, transaction) => sum + Math.abs(transaction.amountCents), 0),
      outflowsCents: matching.filter((transaction) => transaction.amountCents > 0)
        .reduce((sum, transaction) => sum + transaction.amountCents, 0),
      expenseCents: matching.filter((transaction) => transaction.movementType === "expense" && transaction.amountCents > 0)
        .reduce((sum, transaction) => sum + transaction.amountCents, 0),
      count: matching.length
    };
  });
}

function dateLabel(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
}

function rangeLabel(start: string, end: string): string {
  return `${dateLabel(start)} a ${dateLabel(end)}`;
}

function selectedPeriod(filters: FinanceFilters, dataset: FinanceDataset): string {
  return filters.month === "all"
    ? rangeLabel(dataset.metadata.periodStart, dataset.metadata.periodEnd)
    : monthName(filters.month);
}

function recordNote(transactions: Transaction[]): string {
  const pendingCount = transactions.filter((transaction) => transaction.pending).length;
  return `${transactions.length - pendingCount} registros confirmados analisados${pendingCount ? `; ${pendingCount} pendente(s) apresentados à parte` : ""}`;
}

function tableFor(transactions: Transaction[], dataset: FinanceDataset) {
  const accountNames = new Map(dataset.accounts.map((account) => [account.id, account.name]));
  return transactions.map((transaction) => ({
    Data: formatDate(transaction.date),
    Descrição: transaction.description,
    Conta: accountNames.get(transaction.accountId) ?? "Conta não identificada",
    Categoria: transaction.category,
    Valor: `${transaction.amountCents > 0 ? "−" : "+"}${formatMoney(Math.abs(transaction.amountCents), transaction.currency)}`,
    Situação: transaction.pending ? "Pendente" : "Confirmada"
  }));
}

function monthsFromQuestion(text: string, dataset: FinanceDataset): string[] {
  const pattern = new RegExp(`(${Object.keys(MONTHS).join("|")})(?:\\s+(?:de\\s+)?(20\\d{2}))?`, "g");
  const matches = [...text.matchAll(pattern)];
  const explicitYears = [...text.matchAll(/\b20\d{2}\b/g)].map((match) => match[0]);
  const commonYear = new Set(explicitYears).size === 1 ? explicitYears[0] : null;
  const latestYear = dataset.metadata.periodEnd.slice(0, 4);
  return matches.map((match) => {
    const year = match[2] ?? commonYear ?? latestYear;
    return `${year}-${MONTHS[match[1]]}`;
  });
}

function monthFromQuestion(text: string, dataset: FinanceDataset): string | null {
  return monthsFromQuestion(text, dataset)[0] ?? null;
}

function lastMonthsStart(periodEnd: string, monthCount: number): string {
  const [year, month] = periodEnd.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - monthCount, 1));
  return `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

function compareMonths(monthKeys: string[], transactions: Transaction[], currency: Currency) {
  const monthly = transactionsByMonth(transactions, currency);
  const selectedKeys = monthKeys.length >= 2
    ? monthKeys.slice(0, 2)
    : monthly.slice(-2).map((month) => month.month);
  return selectedKeys.map((key) => monthly.find((month) => month.month === key))
    .filter((month): month is NonNullable<typeof month> => Boolean(month));
}

function dateRange(periodStart: string, periodEnd: string, rows: Transaction[]): Transaction[] {
  return rows.filter((transaction) => transaction.date >= periodStart && transaction.date <= periodEnd);
}

function hasMonthInQuestion(text: string, dataset: FinanceDataset): boolean {
  return monthFromQuestion(text, dataset) !== null;
}

function normalizeForMatch(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

const CATEGORY_MATCHERS: Array<{ category: string; keywords: string[] }> = [
  { category: "Alimentação", keywords: ["alimenta", "comida", "mercado", "restaurante", "cafe", "padaria"] },
  { category: "Moradia", keywords: ["moradia", "aluguel", "energia", "agua", "luz"] },
  { category: "Transporte", keywords: ["transport", "uber", "onibus", "metro", "passagem"] },
  { category: "Saúde", keywords: ["saude", "farmacia", "medico", "consulta", "remedio"] },
  { category: "Compras", keywords: ["compra", "loja", "papelaria", "shopping"] },
  { category: "Assinaturas", keywords: ["assinatura", "stream", "cloudnote", "mensalidade"] },
  { category: "Serviços", keywords: ["servico", "internet", "celular", "recarga"] },
  { category: "Lazer", keywords: ["lazer", "cinema", "entretenimento"] },
  { category: "Renda", keywords: ["salario", "renda", "reembolso", "rendimento"] }
];

const ACCOUNT_MATCHERS: Array<{ accountId: string; keywords: string[] }> = [
  { accountId: "checking-brl", keywords: ["conta corrente", "corrente"] },
  { accountId: "savings-brl", keywords: ["poupanca", "reserva"] },
  { accountId: "usd-checking", keywords: ["dolar", "usd"] },
  { accountId: "eur-reserve", keywords: ["euro", "eur"] },
  { accountId: "credit-brl", keywords: ["cartao", "credito", "fatura"] },
  { accountId: "loan-brl", keywords: ["emprestimo", "financiamento"] }
];

function matchCategory(normalizedText: string): string | null {
  for (const matcher of CATEGORY_MATCHERS) {
    if (matcher.keywords.some((keyword) => normalizedText.includes(keyword))) {
      return matcher.category;
    }
  }
  return null;
}

function matchAccount(normalizedText: string, dataset: FinanceDataset) {
  for (const matcher of ACCOUNT_MATCHERS) {
    if (matcher.keywords.some((keyword) => normalizedText.includes(keyword))) {
      return dataset.accounts.find((account) => account.id === matcher.accountId) ?? null;
    }
  }
  return null;
}

function periodForQuestion(
  filters: FinanceFilters,
  dataset: FinanceDataset,
  asksLast12Months: boolean,
  asksFullHistory: boolean,
  requestedYear: string | null,
  hasMonth: boolean
): { start: string; end: string; label: string } {
  if (asksLast12Months) {
    const start = lastMonthsStart(dataset.metadata.periodEnd, 12);
    return { start, end: dataset.metadata.periodEnd, label: rangeLabel(start, dataset.metadata.periodEnd) };
  }
  if (requestedYear && !hasMonth && !asksFullHistory) {
    const start = `${requestedYear}-01-01`;
    const end = `${requestedYear}-12-31`;
    return { start, end, label: rangeLabel(start, end) };
  }
  if (filters.dateFrom || filters.dateTo) {
    const start = filters.dateFrom || dataset.metadata.periodStart;
    const end = filters.dateTo || dataset.metadata.periodEnd;
    return { start, end, label: rangeLabel(start, end) };
  }
  const periodSet = periodMonths(filters.period, dataset);
  if (periodSet) {
    const keys = [...periodSet];
    const lastKey = keys[keys.length - 1];
    const start = `${keys[0]}-01`;
    const end = `${lastKey}-${new Date(Number(lastKey.slice(0, 4)), Number(lastKey.slice(5, 7)), 0).getDate()}`;
    return { start, end, label: rangeLabel(start, end) };
  }
  const start = filters.month === "all" ? dataset.metadata.periodStart : `${filters.month}-01`;
  const end = filters.month === "all"
    ? dataset.metadata.periodEnd
    : `${filters.month}-${new Date(Number(filters.month.slice(0, 4)), Number(filters.month.slice(5, 7)), 0).getDate()}`;
  return { start, end, label: selectedPeriod(filters, dataset) };
}

export function answerQuestion(
  question: string,
  dataset: FinanceDataset,
  filters: FinanceFilters
): AssistantReply {
  const text = question.toLocaleLowerCase("pt-BR");
  const normalized = normalizeForMatch(question);
  const asksLast12Months = text.includes("12 meses") || text.includes("doze meses") || text.includes("último ano") || text.includes("ultimo ano");
  const asksFullHistory = text.includes("24 meses") || text.includes("2 anos") || text.includes("dois anos") || text.includes("todo o período") || text.includes("histórico completo");
  const asksYear = text.includes("ano") || text.includes("anual") || asksFullHistory;
  const asksCurrentMonth = text.includes("deste mês") || text.includes("deste mes") || text.includes("este mês") || text.includes("este mes");
  const questionMonth = monthFromQuestion(text, dataset);
  const selectedMonth = asksLast12Months || asksFullHistory || asksYear
    ? "all"
    : questionMonth ?? (asksCurrentMonth ? dataset.metadata.periodEnd.slice(0, 7) : filters.month);
  const matchedAccount = matchAccount(normalized, dataset);
  const matchedCategory = matchCategory(normalized);
  const activeFilters: FinanceFilters = {
    ...filters,
    month: selectedMonth,
    ...(asksLast12Months || asksFullHistory || asksYear ? { dateFrom: "", dateTo: "" } : {})
  };
  const hasMonth = hasMonthInQuestion(text, dataset);
  const requestedYear = text.match(/\b20\d{2}\b/)?.[0] ?? null;
  const requestedPeriod = periodForQuestion(activeFilters, dataset, asksLast12Months, asksFullHistory, requestedYear, hasMonth);
  const baseRows = dateRange(
    requestedPeriod.start,
    requestedPeriod.end,
    filterTransactions(dataset, activeFilters)
  );
  const wantsAccountScopedStatement =
    Boolean(matchedAccount) &&
    (normalized.includes("extrato") || normalized.includes("transac") || normalized.includes("gast") || normalized.includes("ultima") || normalized.includes("movimenta"));
  const rows = wantsAccountScopedStatement && matchedAccount
    ? baseRows.filter((transaction) => transaction.accountId === matchedAccount.id)
    : baseRows;
  const accountNote = wantsAccountScopedStatement && matchedAccount ? ` na conta ${matchedAccount.name}` : "";
  const counts = recordNote(rows);
  const period = requestedPeriod.label;

  if (
    (normalized.includes("conta") || normalized.includes("mostrar minhas contas") || normalized.includes("saldo")) &&
    !wantsAccountScopedStatement &&
    !matchedCategory
  ) {
    const assets = dataset.accounts.filter((account) => account.classification === "asset");
    const liabilities = dataset.accounts.filter((account) => account.classification === "liability");
    const table = [...assets, ...liabilities].map((account) => ({
      Conta: account.name,
      Tipo: account.classification === "liability" ? "Dívida" : "Dinheiro",
      Saldo: formatMoney(account.balanceCents, account.currency),
      Disponível: account.availableBalanceCents === null
        ? "Não informado"
        : formatMoney(account.availableBalanceCents, account.currency),
      "Limite de crédito": account.creditLimitCents === null
        ? "Não informado"
        : formatMoney(account.creditLimitCents, account.currency),
      "Limite disponível": account.availableCreditCents === null
        ? "Não informado"
        : formatMoney(account.availableCreditCents, account.currency)
    }));
    const brlAvailable = assets
      .filter((account) => account.currency === "BRL" && account.availableBalanceCents !== null)
      .reduce((sum, account) => sum + (account.availableBalanceCents ?? 0), 0);
    const usdAccount = assets.find((account) => account.currency === "USD");
    const brlDebt = liabilities
      .filter((account) => account.currency === "BRL")
      .reduce((sum, account) => sum + account.balanceCents, 0);
    const highlights: ChatHighlight[] = [
      { label: "Disponível BRL", value: formatMoney(brlAvailable, "BRL"), tone: "income" },
      ...(usdAccount && usdAccount.availableBalanceCents !== null
        ? [{ label: "Disponível USD", value: formatMoney(usdAccount.availableBalanceCents, "USD"), tone: "income" as const }]
        : []),
      { label: "Dívidas BRL", value: formatMoney(brlDebt, "BRL"), tone: "expense" },
      { label: "Contas ativas", value: String(dataset.accounts.length), tone: "neutral" }
    ];
    return {
      text: `Posição das contas em ${dateLabel(dataset.metadata.periodEnd)}. Foram consultadas ${dataset.accounts.length} contas fictícias; saldos permanecem separados por moeda (sem conversão) e dívidas/limites não são somados como dinheiro disponível.`,
      highlights,
      table
    };
  }

  if (text.includes("pendente")) {
    const pending = rows.filter((transaction) => transaction.pending);
    return {
      text: `No período ${period}${accountNote}, encontrei ${pending.length} transações pendentes em ${rows.length} registros. Elas aparecem separadas e não entram nos totais confirmados.`,
      highlights: [
        { label: "Pendentes", value: String(pending.length), tone: "expense" },
        { label: "Registros analisados", value: String(rows.length), tone: "neutral" }
      ],
      table: tableFor(pending, dataset)
    };
  }

  if (text.includes("últimas") || text.includes("ultimas") || text.includes("transações") || text.includes("transacoes") || text.includes("extrato")) {
    const recent = latestTransactions(rows, matchedAccount ? 10 : 5);
    return {
      text: `As movimentações mais recentes no período ${period}${accountNote}: ${counts}.`,
      table: tableFor(recent, dataset)
    };
  }

  if (text.includes("compare") || text.includes("compar")) {
    const comparisonFilters = { ...filters, month: "all", dateFrom: "", dateTo: "" };
    const comparisonRows = filterTransactions(dataset, comparisonFilters);
    const currencies = filters.currency === "all" ? CURRENCIES : [filters.currency as Currency];
    const askedMonths = monthsFromQuestion(text, dataset);
    const monthlyKeys = transactionsByMonth(comparisonRows, currencies[0] ?? "BRL").map((month) => month.month);
    const comparedMonths = askedMonths.length >= 2
      ? askedMonths.slice(0, 2)
      : monthlyKeys.slice(-2);
    const compareTable = currencies.flatMap((currency) =>
      compareMonths(comparedMonths, comparisonRows, currency).map((month) => ({
        Mês: monthName(month.month),
        Moeda: currency,
        Gastos: formatMoney(month.expenseCents, currency),
        Registros: String(month.count)
      }))
    );
    const comparedSet = new Set(comparedMonths);
    const count = comparisonRows.filter((transaction) =>
      comparedSet.has(transaction.date.slice(0, 7)) && !transaction.pending
    ).length;
    const comparisonPeriod = comparedMonths.map(monthName).join(" e ");
    return {
      text: `Comparação de gastos confirmados entre ${comparisonPeriod}; foram analisados ${count} registros confirmados. Cada moeda é comparada separadamente.`,
      table: compareTable
    };
  }

  if (text.includes("padrão") || text.includes("padrao") || text.includes("padrões") || text.includes("padroes") || text.includes("principais gastos") || text.includes("maiores gastos")) {
    const confirmedExpenses = rows.filter((transaction) =>
      !transaction.pending &&
      transaction.movementType === "expense" &&
      transaction.amountCents > 0
    );
    if (!confirmedExpenses.length) {
      return {
        text: `Não encontrei gastos confirmados de consumo no período ${period}${accountNote} para identificar padrões. Foram verificados ${rows.length} registros; transferências internas, pagamentos de dívida e pendências ficam fora dessa análise.`
      };
    }

    const patternRows: Array<{
      currency: Currency;
      position: number;
      category: string;
      amountCents: number;
      sharePct: number;
      count: number;
      merchants: string[];
    }> = [];

    for (const currency of CURRENCIES) {
      const currencyExpenses = confirmedExpenses.filter((transaction) => transaction.currency === currency);
      if (!currencyExpenses.length) continue;
      const totalExpense = currencyExpenses.reduce((sum, transaction) => sum + transaction.amountCents, 0);
      const byCategory = new Map<string, { amountCents: number; count: number; merchants: Map<string, number> }>();
      for (const transaction of currencyExpenses) {
        const entry = byCategory.get(transaction.category) ?? { amountCents: 0, count: 0, merchants: new Map<string, number>() };
        entry.amountCents += transaction.amountCents;
        entry.count += 1;
        entry.merchants.set(transaction.description, (entry.merchants.get(transaction.description) ?? 0) + transaction.amountCents);
        byCategory.set(transaction.category, entry);
      }
      [...byCategory.entries()]
        .sort((a, b) => b[1].amountCents - a[1].amountCents)
        .slice(0, 3)
        .forEach(([category, entry], index) => {
          const merchants = [...entry.merchants.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([name]) => name);
          patternRows.push({
            currency,
            position: index + 1,
            category,
            amountCents: entry.amountCents,
            sharePct: totalExpense > 0 ? Math.round((entry.amountCents / totalExpense) * 100) : 0,
            count: entry.count,
            merchants
          });
        });
    }

    const primaryCurrency = patternRows[0]?.currency ?? "BRL";
    const topPrimary = patternRows.filter((item) => item.currency === primaryCurrency).slice(0, 3);
    const headline = topPrimary
      .map((item) =>
        `${item.position}º ${item.category} (${formatMoney(item.amountCents, item.currency)}, ${item.sharePct}% do consumo em ${item.currency}, ${item.count} registro(s); ex.: ${item.merchants.slice(0, 2).join(", ")})`
      )
      .join("; ");

    return {
      text: `Três maiores padrões de gasto confirmados no período ${period}${accountNote}; ${counts}. Transferências internas e pagamentos de dívida foram excluídos, e as moedas não são convertidas. Destaque em ${primaryCurrency}: ${headline}.`,
      highlights: topPrimary.map((item) => ({
        label: `${item.position}º ${item.category} (${item.currency})`,
        value: `${formatMoney(item.amountCents, item.currency)} · ${item.sharePct}%`,
        tone: "expense" as const
      })),
      table: patternRows.map((item) => ({
        Posição: `${item.position}º`,
        Categoria: item.category,
        Moeda: item.currency,
        "Total confirmado": formatMoney(item.amountCents, item.currency),
        Participação: `${item.sharePct}%`,
        Registros: String(item.count),
        "Principais estabelecimentos": item.merchants.join(", ")
      }))
    };
  }

  if (text.includes("categoria") || matchedCategory || text.includes("gastei") || text.includes("despesa")) {
    const requestedCategory = matchedCategory;
    if (requestedCategory === "Renda") {
      const incomeRows = rows.filter((transaction) => !transaction.pending && transaction.category === "Renda" && transaction.amountCents < 0);
      if (!incomeRows.length) {
        return { text: `Não encontrei entradas confirmadas em Renda no período ${period}${accountNote}.` };
      }
      const byCurrency = CURRENCIES
        .map((currency) => {
          const matching = incomeRows.filter((transaction) => transaction.currency === currency);
          return {
            currency,
            amountCents: matching.reduce((sum, transaction) => sum + Math.abs(transaction.amountCents), 0),
            count: matching.length
          };
        })
        .filter((entry) => entry.count > 0);
      return {
        text: `Entradas confirmadas na categoria Renda no período ${period}${accountNote}; ${counts}.`,
        highlights: byCurrency.map((entry) => ({
          label: `Renda (${entry.currency})`,
          value: formatMoney(entry.amountCents, entry.currency),
          tone: "income" as const
        })),
        table: byCurrency.map((entry) => ({
          Categoria: "Renda",
          Moeda: entry.currency,
          Total: formatMoney(entry.amountCents, entry.currency),
          Registros: String(entry.count)
        }))
      };
    }

    const categories = summarizeTransactions(rows).flatMap((total) =>
      topCategories(rows, total.currency).filter((entry) =>
        !requestedCategory || entry.category === requestedCategory
      ).map((entry) => ({ ...entry, currency: total.currency }))
    );
    if (!categories.length) {
      return { text: `Não encontrei saídas confirmadas${requestedCategory ? ` em ${requestedCategory}` : ""} no período ${period}${accountNote}. Foram verificados ${rows.length} registros, incluindo pendentes que não entram no total.` };
    }
    const highlights: ChatHighlight[] = categories.slice(0, 3).map((entry) => ({
      label: `${entry.category} (${entry.currency})`,
      value: formatMoney(entry.amountCents, entry.currency),
      tone: "expense"
    }));
    return {
      text: `${requestedCategory ? `Gastos em ${requestedCategory}` : "Categorias com maiores gastos"} no período ${period}${accountNote}; ${counts}. Transferências e pagamentos de dívidas não são classificados como consumo. Os valores permanecem separados por moeda.`,
      highlights,
      table: categories.slice(0, requestedCategory ? 3 : 6).map((entry) => ({
        Categoria: entry.category,
        Moeda: entry.currency,
        Total: formatMoney(entry.amountCents, entry.currency),
        Registros: String(entry.count)
      }))
    };
  }

  if (text.includes("entrada") || text.includes("saída") || text.includes("saida") || text.includes("movimenta") || text.includes("resum")) {
    const totals = summarizeTransactions(rows);
    if (!totals.length) return { text: `Não há movimentações nesse recorte (${period}${accountNote}). Ajuste os filtros e tente novamente.` };
    const primary = totals[0];
    const highlights: ChatHighlight[] = [
      { label: `Entradas (${primary.currency})`, value: `+${formatMoney(primary.inflowsCents, primary.currency)}`, tone: "income" },
      { label: `Saídas (${primary.currency})`, value: `−${formatMoney(primary.outflowsCents, primary.currency)}`, tone: "expense" },
      { label: `Consumo (${primary.currency})`, value: formatMoney(primary.expenseCents, primary.currency), tone: "neutral" }
    ];
    return {
      text: `Entradas e saídas confirmadas no período ${period}${accountNote}; ${counts}. Pendências não foram somadas aos confirmados e moedas permanecem separadas.`,
      highlights,
      table: totals.map((total) => ({
        Moeda: total.currency,
        Entradas: formatMoney(total.inflowsCents, total.currency),
        Saídas: formatMoney(total.outflowsCents, total.currency),
        "Transferências internas": formatMoney(total.internalTransferCents, total.currency),
        "Pagamentos de dívida": formatMoney(total.debtPaymentCents, total.currency),
        "Saídas pendentes": formatMoney(total.pendingOutflowsCents, total.currency)
      }))
    };
  }

  if (text.includes("12 meses") || text.includes("ano") || text.includes("mensal") || text.includes("mês") || text.includes("mes")) {
    const totals = summarizeTransactions(rows);
    const currency = filters.currency === "all"
      ? totals[0]?.currency ?? "BRL"
      : filters.currency as Currency;
    const monthly = transactionsByMonth(rows, currency);
    return {
      text: `Visão mensal de ${currency} no período ${period}${accountNote}; ${rows.filter((transaction) => transaction.currency === currency && !transaction.pending).length} registros confirmados analisados. Pendências ficam fora dos totais.`,
      table: monthly.map((month) => ({
        Mês: monthName(month.month),
        Entradas: formatMoney(month.inflowsCents, currency),
        Saídas: formatMoney(month.outflowsCents, currency),
        Registros: String(month.count)
      }))
    };
  }

  return {
    text: `Não consegui responder "${question.trim()}" com os dados locais disponíveis. Sem inventar números, posso ajudar com: contas e saldos, últimas transações, extrato de uma conta (corrente, poupança, cartão, dólar, euro), gastos por categoria (ex.: Moradia, Alimentação, Transporte, Saúde, Compras, Lazer, Assinaturas), três maiores padrões de gasto, transações pendentes ou visão mensal. Use uma das sugestões abaixo.`
  };
}

export function buildAccountSummaryForRag(
  dataset: FinanceDataset,
  filters: FinanceFilters
): RagAccountContext {
  const rows = filterTransactions(dataset, filters);
  const periodSet = periodMonths(filters.period, dataset);
  const periodKeys = periodSet ? [...periodSet] : null;
  const periodLabel = filters.dateFrom || filters.dateTo
    ? rangeLabel(filters.dateFrom || dataset.metadata.periodStart, filters.dateTo || dataset.metadata.periodEnd)
    : !periodKeys
      ? selectedPeriod(filters, dataset)
      : periodKeys.length === 1
        ? monthName(periodKeys[0])
        : `${dateLabel(`${periodKeys[0]}-01`)} a ${dateLabel(`${periodKeys[periodKeys.length - 1]}-${new Date(Number(periodKeys[periodKeys.length - 1].slice(0, 4)), Number(periodKeys[periodKeys.length - 1].slice(5, 7)), 0).getDate()}`)}`;

  const summaries = summarizeTransactions(rows);
  return {
    periodLabel,
    accountCount: dataset.accounts.length,
    confirmedCount: rows.filter((transaction) => !transaction.pending).length,
    pendingCount: rows.filter((transaction) => transaction.pending).length,
    byCurrency: summaries.map((summary) => ({
      currency: summary.currency,
      inflowsCents: summary.inflowsCents,
      outflowsCents: summary.outflowsCents,
      expenseCents: summary.expenseCents,
      topCategories: topCategories(rows, summary.currency).slice(0, 3)
    }))
  };
}

export function accountNameById(dataset: FinanceDataset, accountId: string): string {
  return dataset.accounts.find((account) => account.id === accountId)?.name ?? "Conta não identificada";
}
