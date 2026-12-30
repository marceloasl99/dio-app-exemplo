import type {
  AssistantReply,
  Currency,
  CurrencyTotals,
  FinanceDataset,
  FinanceFilters,
  Transaction
} from "./types";
import { formatDate, formatMoney, monthName } from "./formatting";

export const DEFAULT_FILTERS: FinanceFilters = {
  month: "all",
  category: "all",
  accountId: "all",
  currency: "all",
  status: "all",
  search: ""
};

const CURRENCIES: Currency[] = ["BRL", "USD", "EUR"];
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
  return dataset.transactions.filter((transaction) => {
    const matchesMonth = filters.month === "all" || transaction.date.startsWith(filters.month);
    const matchesCategory = filters.category === "all" || transaction.category === filters.category;
    const matchesAccount = filters.accountId === "all" || transaction.accountId === filters.accountId;
    const matchesCurrency = filters.currency === "all" || transaction.currency === filters.currency;
    const matchesStatus = filters.status === "all" ||
      (filters.status === "pending" ? transaction.pending : !transaction.pending);
    const matchesSearch = !search ||
      `${transaction.description} ${transaction.category}`.toLocaleLowerCase("pt-BR").includes(search);
    return matchesMonth && matchesCategory && matchesAccount && matchesCurrency && matchesStatus && matchesSearch;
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

export function transactionsByMonth(transactions: Transaction[], currency: Currency) {
  return Array.from({ length: 12 }, (_, index) => {
    const month = `2026-${String(index + 1).padStart(2, "0")}`;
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

function selectedPeriod(filters: FinanceFilters): string {
  return filters.month === "all"
    ? "01/01/2026 a 31/12/2026"
    : `${monthName(filters.month)} de 2026`;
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

function monthFromQuestion(text: string): string | null {
  for (const [name, number] of Object.entries(MONTHS)) {
    if (text.includes(name)) return `2026-${number}`;
  }
  return null;
}

function compareMonths(question: string, transactions: Transaction[], currency: Currency) {
  const askedMonths = Object.entries(MONTHS)
    .filter(([name]) => question.includes(name))
    .map(([, number]) => `2026-${number}`);
  const monthly = transactionsByMonth(transactions, currency);
  const selected = askedMonths.length >= 2
    ? [monthly.find((month) => month.month === askedMonths[0]), monthly.find((month) => month.month === askedMonths[1])]
    : [monthly[10], monthly[11]];
  return selected.filter((month): month is NonNullable<typeof month> => Boolean(month));
}

export function answerQuestion(
  question: string,
  dataset: FinanceDataset,
  filters: FinanceFilters
): AssistantReply {
  const text = question.toLocaleLowerCase("pt-BR");
  const asksYear = text.includes("12 meses") || text.includes("ano") || text.includes("anual");
  const asksCurrentMonth = text.includes("deste mês") || text.includes("deste mes") || text.includes("este mês") || text.includes("este mes");
  const selectedMonth = asksYear ? "all" : monthFromQuestion(text) ?? (asksCurrentMonth ? "2026-12" : filters.month);
  const activeFilters = { ...filters, month: selectedMonth };
  const rows = filterTransactions(dataset, activeFilters);
  const counts = recordNote(rows);
  const period = selectedPeriod(activeFilters);

  if (text.includes("conta") || text.includes("mostrar minhas contas") || text.includes("saldo")) {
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
    return {
      text: `Posição das contas em 31/12/2026. Foram consultadas ${dataset.accounts.length} contas fictícias; os saldos são mostrados por moeda e não foram convertidos.`,
      table
    };
  }

  if (text.includes("últimas") || text.includes("ultimas") || text.includes("transações") || text.includes("transacoes") || text.includes("extrato")) {
    const recent = latestTransactions(rows, 5);
    return {
      text: `As movimentações mais recentes no período ${period}: ${counts}.`,
      table: tableFor(recent, dataset)
    };
  }

  if (text.includes("compare") || text.includes("compar")) {
    const comparisonFilters = { ...filters, month: "all" };
    const comparisonRows = filterTransactions(dataset, comparisonFilters);
    const currencies = filters.currency === "all" ? CURRENCIES : [filters.currency as Currency];
    const compareTable = currencies.flatMap((currency) =>
      compareMonths(text, comparisonRows, currency).map((month) => ({
        Mês: monthName(month.month),
        Moeda: currency,
        Gastos: formatMoney(month.expenseCents, currency),
        Registros: String(month.count)
      }))
    );
    const count = comparisonRows.filter((transaction) => !transaction.pending).length;
    return {
      text: `Comparação de gastos confirmados entre os meses indicados (ou novembro e dezembro de 2026); foram analisados ${count} registros confirmados no período anual filtrado. Cada moeda é comparada separadamente.`,
      table: compareTable
    };
  }

  if (text.includes("categoria") || text.includes("alimentação") || text.includes("alimentacao") || text.includes("gastei")) {
    const requestedCategory = text.includes("aliment") ? "Alimentação" : null;
    const categories = summarizeTransactions(rows).flatMap((total) =>
      topCategories(rows, total.currency).filter((entry) =>
        !requestedCategory || entry.category === requestedCategory
      ).map((entry) => ({ ...entry, currency: total.currency }))
    );
    if (!categories.length) {
      return { text: `Não encontrei saídas confirmadas para essa categoria no período ${period}. Foram verificados ${rows.length} registros, incluindo pendentes que não entram no total.` };
    }
    return {
      text: `${requestedCategory ? `Gastos em ${requestedCategory}` : "Categorias com maiores gastos"} no período ${period}; ${counts}. Transferências e pagamentos de dívidas não são classificados como consumo. Os valores permanecem separados por moeda.`,
      table: categories.slice(0, requestedCategory ? 3 : 6).map((entry) => ({
        Categoria: entry.category,
        Moeda: entry.currency,
        Total: formatMoney(entry.amountCents, entry.currency),
        Registros: String(entry.count)
      }))
    };
  }

  if (text.includes("entrada") || text.includes("saída") || text.includes("saida") || text.includes("movimenta")) {
    const totals = summarizeTransactions(rows);
    if (!totals.length) return { text: `Não há movimentações nesse recorte (${period}). Ajuste os filtros e tente novamente.` };
    return {
      text: `Entradas e saídas confirmadas no período ${period}; ${counts}. Pendências não foram somadas aos confirmados.`,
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
      text: `Visão mensal de ${currency} para 2026; ${rows.filter((transaction) => transaction.currency === currency && !transaction.pending).length} registros confirmados analisados. O arquivo cobre janeiro a dezembro; pendências ficam fora dos totais.`,
      table: monthly.map((month) => ({
        Mês: monthName(month.month),
        Entradas: formatMoney(month.inflowsCents, currency),
        Saídas: formatMoney(month.outflowsCents, currency),
        Registros: String(month.count)
      }))
    };
  }

  if (text.includes("pendente")) {
    const pending = rows.filter((transaction) => transaction.pending);
    return {
      text: `No período ${period}, encontrei ${pending.length} transações pendentes em ${rows.length} registros. Elas aparecem separadas e não entram nos totais confirmados.`,
      table: tableFor(pending, dataset)
    };
  }

  return {
    text: `Posso ajudar com contas, saldos, extrato, categorias, entradas e saídas, transações pendentes ou visão mensal. Os dados são locais e fictícios. Tente uma das sugestões ou refine o filtro do extrato.`
  };
}

export function accountNameById(dataset: FinanceDataset, accountId: string): string {
  return dataset.accounts.find((account) => account.id === accountId)?.name ?? "Conta não identificada";
}
