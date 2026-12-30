import { summarizeTransactions } from "./calculations";
import { formatDate } from "./formatting";
import type { FinanceDataset, FinanceFilters, MovementType, Transaction } from "./types";

const MOVEMENT_LABELS: Record<MovementType, string> = {
  income: "Entrada",
  expense: "Despesa",
  internal_transfer: "Transferência interna",
  debt_payment: "Pagamento de dívida"
};

export function escapeCsvCell(value: string): string {
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(value);
  const safe = needsFormulaGuard ? `'${value}` : value;
  if (/[;"\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function formatPlainAmount(amountCents: number): string {
  const signed = amountCents > 0 ? -Math.abs(amountCents) : Math.abs(amountCents);
  return (signed / 100).toFixed(2).replace(".", ",");
}

export function statementToCsv(
  transactions: Transaction[],
  dataset: FinanceDataset,
  _filters: FinanceFilters
): string {
  const accountNames = new Map(dataset.accounts.map((account) => [account.id, account.name]));
  const header = ["Data", "Descrição", "Conta", "Categoria", "Tipo", "Situação", "Moeda", "Valor (sinal bancário)", "Fonte"];
  const rows = transactions.map((transaction) => [
    formatDate(transaction.date),
    transaction.description,
    accountNames.get(transaction.accountId) ?? "Conta não identificada",
    transaction.category,
    MOVEMENT_LABELS[transaction.movementType] ?? transaction.movementType,
    transaction.pending ? "Pendente" : "Confirmada",
    transaction.currency,
    formatPlainAmount(transaction.amountCents),
    "Dados fictícios (MatriX Bank)"
  ].map((cell, index) => (index === 7 ? cell : escapeCsvCell(cell))).join(";"));

  return `\uFEFF${header.join(";")}\r\n${rows.join("\r\n")}\r\n`;
}

export function statementToJson(
  transactions: Transaction[],
  dataset: FinanceDataset,
  filters: FinanceFilters
): string {
  const accountNames = new Map(dataset.accounts.map((account) => [account.id, account.name]));
  const summaryByCurrency = summarizeTransactions(transactions).map((summary) => ({
    currency: summary.currency,
    inflows: summary.inflowsCents / 100,
    outflows: summary.outflowsCents / 100,
    expenses: summary.expenseCents / 100,
    internalTransfers: summary.internalTransferCents / 100,
    debtPayments: summary.debtPaymentCents / 100,
    pendingOutflows: summary.pendingOutflowsCents / 100,
    confirmedCount: summary.confirmedCount,
    pendingCount: summary.pendingCount
  }));

  const payload = {
    warning: "Dados fictícios de demonstração — não representam contas bancárias reais.",
    source: dataset.metadata.source,
    currencyConvention: "Na saída JSON, valores positivos representam entrada e negativos representam saída (sinal bancário); amountCentsPlaid preserva a convenção Plaid original.",
    exportedAt: new Date().toISOString(),
    filters,
    recordCount: transactions.length,
    summaryByCurrency,
    transactions: transactions.map((transaction) => ({
      id: transaction.id,
      date: transaction.date,
      description: transaction.description,
      accountId: transaction.accountId,
      accountName: accountNames.get(transaction.accountId) ?? "Conta não identificada",
      category: transaction.category,
      movementType: transaction.movementType,
      status: transaction.pending ? "pending" : "confirmed",
      currency: transaction.currency,
      amount: (transaction.amountCents > 0 ? -Math.abs(transaction.amountCents) : Math.abs(transaction.amountCents)) / 100,
      amountCentsPlaid: transaction.amountCents
    }))
  };

  return `${JSON.stringify(payload, null, 2)}\n`;
}

export function buildExportFilename(filters: FinanceFilters, extension: "csv" | "json"): string {
  const rangePart = filters.dateFrom || filters.dateTo
    ? `${filters.dateFrom || "inicio"}_a_${filters.dateTo || "fim"}`
    : filters.month !== "all"
      ? filters.month
      : filters.period !== "all"
        ? filters.period
        : "2025-2026";
  const currencyPart = filters.currency !== "all" ? `-${filters.currency.toLowerCase()}` : "";
  return `matrix-bank-extrato-${rangePart}${currencyPart}.${extension}`;
}

export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
