import { describe, expect, it } from "vitest";
import rawDataset from "../../data/financial-demo.json";
import {
  answerQuestion,
  buildAccountSummaryForRag,
  DEFAULT_FILTERS,
  filterTransactions,
  summarizeTransactions,
  topCategories,
  transactionsByMonth
} from "./calculations";
import type { FinanceDataset } from "./types";

const dataset = rawDataset as FinanceDataset;

describe("MatriX local financial sample", () => {
  it("contains six accounts and 504 records across 24 complete months", () => {
    expect(dataset.accounts).toHaveLength(6);
    expect(dataset.transactions).toHaveLength(504);
    expect(dataset.metadata.periodStart).toBe("2025-01-01");
    expect(dataset.metadata.periodEnd).toBe("2026-12-31");
    expect(new Set(dataset.transactions.map((transaction) => transaction.id)).size).toBe(504);
    expect(dataset.transactions.every((transaction) =>
      dataset.accounts.some((account) => account.id === transaction.accountId)
    )).toBe(true);
    for (let year = 2025; year <= 2026; year += 1) {
      for (let month = 1; month <= 12; month += 1) {
        const monthKey = `${year}-${String(month).padStart(2, "0")}`;
        expect(dataset.transactions.filter((transaction) => transaction.date.startsWith(monthKey))).toHaveLength(21);
      }
    }
    expect(transactionsByMonth(dataset.transactions, "BRL")).toHaveLength(24);
    expect(transactionsByMonth(dataset.transactions, "BRL")[0]?.month).toBe("2025-01");
    expect(transactionsByMonth(dataset.transactions, "BRL").at(-1)?.month).toBe("2026-12");
  });

  it("answers last-12-month and full-24-month requests with the correct periods", () => {
    const last12 = answerQuestion("Mostrar visão dos últimos 12 meses", dataset, DEFAULT_FILTERS);
    expect(last12.table).toHaveLength(12);
    expect(last12.text).toContain("01/01/2026 a 31/12/2026");

    const full24 = answerQuestion("Mostrar visão dos últimos 24 meses", dataset, DEFAULT_FILTERS);
    expect(full24.table).toHaveLength(24);
    expect(full24.text).toContain("01/01/2025 a 31/12/2026");
    expect(full24.text).toContain("registros confirmados analisados");
  });

  it("compares the same named month across both years when years are requested", () => {
    const reply = answerQuestion("Compare março de 2025 e março de 2026", dataset, DEFAULT_FILTERS);
    expect(reply.table?.some((row) => row["Mês"] === "março de 2025")).toBe(true);
    expect(reply.table?.some((row) => row["Mês"] === "março de 2026")).toBe(true);
  });

  it("keeps exactly three pending records out of confirmed totals", () => {
    const pending = dataset.transactions.filter((transaction) => transaction.pending);
    expect(pending).toHaveLength(3);
    expect(dataset.metadata.pendingCount).toBe(3);
    const totals = summarizeTransactions(dataset.transactions);
    expect(totals.reduce((sum, total) => sum + total.pendingCount, 0)).toBe(3);
    expect(totals.every((total) => total.confirmedCount + total.pendingCount > 0)).toBe(true);
  });

  it("never combines currencies and preserves the Plaid sign convention", () => {
    const currencies = new Set(dataset.transactions.map((transaction) => transaction.currency));
    expect([...currencies].sort()).toEqual(["BRL", "EUR", "USD"]);
    expect(dataset.transactions.find((transaction) => transaction.category === "Renda")?.amountCents).toBeLessThan(0);
    expect(dataset.transactions.find((transaction) => transaction.category === "Alimentação")?.amountCents).toBeGreaterThan(0);
    expect(summarizeTransactions(dataset.transactions).map((summary) => summary.currency).sort()).toEqual(["BRL", "EUR", "USD"]);
  });

  it("omits internal transfers and debt payments from consumption category totals", () => {
    const brlCategories = topCategories(dataset.transactions, "BRL");
    expect(brlCategories.every((category) => category.category !== "Transferência entre contas")).toBe(true);
    expect(brlCategories.every((category) => category.category !== "Pagamento de dívida")).toBe(true);
  });

  it("marks the EUR availability and loan availability as not informed", () => {
    expect(dataset.accounts.find((account) => account.id === "eur-reserve")?.availableBalanceCents).toBeNull();
    const loan = dataset.accounts.find((account) => account.id === "loan-brl");
    const creditCard = dataset.accounts.find((account) => account.id === "credit-brl");
    expect(loan?.availableBalanceCents).toBeNull();
    expect(loan?.balanceCents).toBeGreaterThan(0);
    expect(creditCard?.availableCreditCents).not.toBeNull();
    expect(creditCard?.availableCreditCents).toBeGreaterThanOrEqual(0);
  });

  it("reconciles each closing account balance from its opening balance and confirmed activity", () => {
    for (const account of dataset.accounts) {
      const signedActivity = dataset.transactions
        .filter((transaction) => transaction.accountId === account.id && !transaction.pending)
        .reduce((sum, transaction) => sum + transaction.amountCents, 0);
      const expectedBalance = account.classification === "asset"
        ? account.openingBalanceCents - signedActivity
        : account.openingBalanceCents + signedActivity;
      expect(account.balanceCents).toBe(expectedBalance);
    }
  });

  it("filters by month, category, currency, account, status and text together", () => {
    const rows = filterTransactions(dataset, {
      ...DEFAULT_FILTERS,
      month: "2026-02",
      category: "Alimentação",
      currency: "BRL",
      accountId: "credit-brl",
      status: "confirmed",
      search: "sabor"
    });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((transaction) =>
      transaction.date.startsWith("2026-02") &&
      transaction.category === "Alimentação" &&
      transaction.currency === "BRL" &&
      transaction.accountId === "credit-brl" &&
      !transaction.pending &&
      `${transaction.description} ${transaction.category}`.toLocaleLowerCase("pt-BR").includes("sabor")
    )).toBe(true);
  });

  it("restricts results to preset dashboard periods", () => {
    const current = filterTransactions(dataset, { ...DEFAULT_FILTERS, period: "current" });
    expect(current).toHaveLength(21);
    expect(current.every((transaction) => transaction.date.startsWith("2026-12"))).toBe(true);

    const last3 = filterTransactions(dataset, { ...DEFAULT_FILTERS, period: "last3" });
    expect(last3).toHaveLength(63);
    expect(last3.every((transaction) => transaction.date >= "2026-10-01")).toBe(true);

    const year = filterTransactions(dataset, { ...DEFAULT_FILTERS, period: "year" });
    expect(year).toHaveLength(252);
    expect(year.every((transaction) => transaction.date.startsWith("2026-"))).toBe(true);
  });

  it("returns an explicit empty result when combined filters match nothing", () => {
    const rows = filterTransactions(dataset, {
      ...DEFAULT_FILTERS,
      period: "current",
      category: "Alimentação",
      accountId: "eur-reserve",
      search: "inexistente"
    });
    expect(rows).toHaveLength(0);
  });

  it("combines preset period with category and account filters", () => {
    const rows = filterTransactions(dataset, {
      ...DEFAULT_FILTERS,
      period: "current",
      category: "Alimentação",
      accountId: "credit-brl"
    });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((transaction) =>
      transaction.date.startsWith("2026-12") &&
      transaction.category === "Alimentação" &&
      transaction.accountId === "credit-brl"
    )).toBe(true);
  });

  it("keeps currencies strictly isolated when filtering", () => {
    const eur = filterTransactions(dataset, { ...DEFAULT_FILTERS, currency: "EUR" });
    expect(eur.length).toBeGreaterThan(0);
    expect(eur.every((transaction) => transaction.currency === "EUR")).toBe(true);
    const usd = filterTransactions(dataset, { ...DEFAULT_FILTERS, currency: "USD" });
    expect(usd.every((transaction) => transaction.currency === "USD")).toBe(true);
  });

  it("uses the full dataset for monthly comparisons and reports only compared records", () => {
    const reply = answerQuestion("Compare meus gastos de novembro e dezembro", dataset, {
      ...DEFAULT_FILTERS,
      month: "2026-02"
    });
    expect(reply.text).toContain("registros confirmados");
    expect(reply.table).toHaveLength(6);
    expect(reply.table?.some((row) => row["Mês"] === "novembro de 2026")).toBe(true);
    expect(reply.table?.some((row) => row["Mês"] === "dezembro de 2026")).toBe(true);
  });

  it("answers the three largest spending patterns with evidence and isolates currencies", () => {
    const reply = answerQuestion("Quais são meus três maiores padrões de gasto?", dataset, DEFAULT_FILTERS);
    expect(reply.text).toContain("Três maiores padrões de gasto confirmados");
    expect(reply.text).toContain("moedas não são convertidas");
    expect(reply.table?.length).toBeGreaterThanOrEqual(3);
    expect(reply.table?.some((row) => row.Moeda === "BRL" && row.Posição === "1º")).toBe(true);
    expect(reply.table?.every((row) => row.Categoria !== "Transferência entre contas")).toBe(true);
    expect(reply.table?.every((row) => row.Categoria !== "Pagamento de dívida")).toBe(true);
    expect(reply.table?.every((row) => Boolean(row["Principais estabelecimentos"]))).toBe(true);
  });

  it("answers latest five transactions and pending transactions", () => {
    const latest = answerQuestion("Ver minhas últimas transações", dataset, DEFAULT_FILTERS);
    expect(latest.table).toHaveLength(5);
    expect(latest.text).toContain("registros confirmados analisados");

    const pending = answerQuestion("Mostrar transações pendentes", dataset, DEFAULT_FILTERS);
    expect(pending.table).toHaveLength(3);
    expect(pending.text).toContain("3 transações pendentes");
  });

  it("builds aggregated RAG context without exposing individual transactions", () => {
    const context = buildAccountSummaryForRag(dataset, DEFAULT_FILTERS);
    expect(context.accountCount).toBe(6);
    expect(context.confirmedCount).toBe(501);
    expect(context.pendingCount).toBe(3);
    expect(context.byCurrency.map((item) => item.currency).sort()).toEqual(["BRL", "EUR", "USD"]);
    expect(context.byCurrency.every((item) => item.topCategories.length <= 3)).toBe(true);
    expect(JSON.stringify(context)).not.toContain("Restaurante Sabor & Arte");
  });

  it("filters transactions by explicit dateFrom and dateTo range", () => {
    const rows = filterTransactions(dataset, {
      ...DEFAULT_FILTERS,
      dateFrom: "2026-02-01",
      dateTo: "2026-03-31"
    });
    expect(rows).toHaveLength(42);
    expect(rows.every((transaction) => transaction.date >= "2026-02-01" && transaction.date <= "2026-03-31")).toBe(true);
  });

  it("recognizes typed categories, account-scoped statements, highlights and unsupported questions", () => {
    const housing = answerQuestion("Quanto gastei com moradia?", dataset, DEFAULT_FILTERS);
    expect(housing.text).toContain("Gastos em Moradia");
    expect(housing.highlights?.length).toBeGreaterThan(0);

    const cardStatement = answerQuestion("Mostrar extrato do cartão de crédito", dataset, DEFAULT_FILTERS);
    expect(cardStatement.text).toContain("Cartão de crédito");
    expect(cardStatement.table?.every((row) => row.Conta === "Cartão de crédito")).toBe(true);

    const accounts = answerQuestion("Mostrar minhas contas", dataset, DEFAULT_FILTERS);
    expect(accounts.highlights?.some((item) => item.label === "Disponível BRL")).toBe(true);

    const unknown = answerQuestion("Qual a previsão do tempo hoje?", dataset, DEFAULT_FILTERS);
    expect(unknown.text).toContain("Sem inventar números");
    expect(unknown.table).toBeUndefined();
  });
});
