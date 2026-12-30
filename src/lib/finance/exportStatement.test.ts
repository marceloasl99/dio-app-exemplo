import { describe, expect, it } from "vitest";
import rawDataset from "../../data/financial-demo.json";
import { DEFAULT_FILTERS, filterTransactions } from "./calculations";
import { buildExportFilename, escapeCsvCell, statementToCsv, statementToJson } from "./exportStatement";
import type { FinanceDataset } from "./types";

const dataset = rawDataset as FinanceDataset;

describe("statement export utilities", () => {
  it("guards CSV cells against formula injection and quotes delimiters", () => {
    expect(escapeCsvCell("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell("+cmd")).toBe("'+cmd");
    expect(escapeCsvCell("-10")).toBe("'-10");
    expect(escapeCsvCell("@alert")).toBe("'@alert");
    expect(escapeCsvCell('Loja; "Especial"')).toBe('"Loja; ""Especial"""');
    expect(escapeCsvCell("Mercado do Bairro")).toBe("Mercado do Bairro");
  });

  it("exports filtered transactions to UTF-8 BOM CSV with semicolon delimiter", () => {
    const filters = { ...DEFAULT_FILTERS, dateFrom: "2026-01-01", dateTo: "2026-01-31" };
    const rows = filterTransactions(dataset, filters);
    const csv = statementToCsv(rows, dataset, filters);

    expect(csv.startsWith("\uFEFFData;Descrição;Conta;Categoria;Tipo;Situação;Moeda;Valor (sinal bancário);Fonte\r\n")).toBe(true);
    const lines = csv.trim().split("\r\n");
    expect(lines).toHaveLength(rows.length + 1);
    expect(csv).toContain("Dados fictícios (MatriX Bank)");
    expect(csv).toContain("Salário mensal");
  });

  it("exports filtered transactions to JSON with warning and isolated currency summaries", () => {
    const filters = { ...DEFAULT_FILTERS, dateFrom: "2026-01-01", dateTo: "2026-03-31" };
    const rows = filterTransactions(dataset, filters);
    const parsed = JSON.parse(statementToJson(rows, dataset, filters));

    expect(parsed.warning).toContain("Dados fictícios");
    expect(parsed.recordCount).toBe(rows.length);
    expect(parsed.transactions).toHaveLength(rows.length);
    expect(parsed.summaryByCurrency.map((item: { currency: string }) => item.currency).sort()).toEqual(["BRL", "EUR", "USD"]);
    expect(parsed.transactions[0]).toHaveProperty("accountName");
    expect(parsed.transactions[0]).toHaveProperty("amountCentsPlaid");
  });

  it("builds descriptive filenames from active filters", () => {
    expect(buildExportFilename({ ...DEFAULT_FILTERS, dateFrom: "2026-01-01", dateTo: "2026-03-31", currency: "BRL" }, "csv"))
      .toBe("matrix-bank-extrato-2026-01-01_a_2026-03-31-brl.csv");
    expect(buildExportFilename({ ...DEFAULT_FILTERS, month: "2026-05" }, "json"))
      .toBe("matrix-bank-extrato-2026-05.json");
    expect(buildExportFilename(DEFAULT_FILTERS, "csv"))
      .toBe("matrix-bank-extrato-2025-2026.csv");
  });
});
