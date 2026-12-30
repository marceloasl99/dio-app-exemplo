import { describe, expect, it } from "vitest";
import rawDataset from "../../data/financial-demo.json";
import {
  answerQuestion,
  DEFAULT_FILTERS,
  filterTransactions,
  summarizeTransactions,
  topCategories
} from "./calculations";
import type { FinanceDataset } from "./types";

const dataset = rawDataset as FinanceDataset;

describe("MatriX local financial sample", () => {
  it("contains six accounts and 252 records across all months of 2026", () => {
    expect(dataset.accounts).toHaveLength(6);
    expect(dataset.transactions).toHaveLength(252);
    expect(dataset.metadata.periodStart).toBe("2026-01-01");
    expect(dataset.metadata.periodEnd).toBe("2026-12-31");
    for (let month = 1; month <= 12; month += 1) {
      const monthKey = `2026-${String(month).padStart(2, "0")}`;
      expect(dataset.transactions.filter((transaction) => transaction.date.startsWith(monthKey))).toHaveLength(21);
    }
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
    expect(dataset.accounts.find((account) => account.id === "loan-brl")?.availableBalanceCents).toBeNull();
    expect(dataset.accounts.find((account) => account.id === "credit-brl")?.availableCreditCents).not.toBeNull();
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

  it("uses the full year for monthly comparisons and includes period and count in numeric answers", () => {
    const reply = answerQuestion("Compare meus gastos de novembro e dezembro", dataset, {
      ...DEFAULT_FILTERS,
      month: "2026-02"
    });
    expect(reply.text).toContain("registros confirmados");
    expect(reply.table).toHaveLength(6);
    expect(reply.table?.some((row) => row["Mês"] === "novembro de 2026")).toBe(true);
    expect(reply.table?.some((row) => row["Mês"] === "dezembro de 2026")).toBe(true);
  });
});
