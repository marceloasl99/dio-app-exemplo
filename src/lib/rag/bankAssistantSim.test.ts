import { describe, expect, it } from "vitest";
import rawDataset from "../../data/financial-demo.json";
import { buildAccountSummaryForRag, DEFAULT_FILTERS } from "../finance/calculations";
import type { FinanceDataset } from "../finance/types";
import { simulateBankRagAssistant } from "./bankAssistantSim";

const dataset = rawDataset as FinanceDataset;

describe("bankAssistantSim (LLM + RAG simulator)", () => {
  it("retrieves relevant institutional documents and citations for all supported topics", () => {
    const cases: Array<[string, string]> = [
      ["O que é Open Finance e como funciona?", "DOC-OF-01"],
      ["Como funcionam os juros do cheque especial?", "DOC-CR-02"],
      ["Quais são os cuidados para não cair em golpes?", "DOC-SEC-03"],
      ["Como organizar meu orçamento mensal?", "DOC-BUD-04"],
      ["Qual a diferença entre saldo, dívida e limite do cartão?", "DOC-CARD-05"],
      ["Como o banco protege meus dados (LGPD) em um assistente com IA?", "DOC-LGPD-06"]
    ];

    for (const [question, expectedDocId] of cases) {
      const reply = simulateBankRagAssistant(question);
      expect(reply.text).toContain(`[${expectedDocId}]`);
      expect(reply.text).toContain("Simulação local");
      expect(reply.ragTrace?.mode).toBe("simulated");
      expect(reply.ragTrace?.citations[0]?.docId).toBe(expectedDocId);
      expect(reply.ragTrace?.steps.length).toBe(5);
      expect(reply.ragTrace?.sampleRequest).toHaveProperty("endpoint", "POST /v1/assistant/rag");
      expect(reply.ragTrace?.sampleResponse).toHaveProperty("mode", "simulated");
    }
  });

  it("injects only aggregated BRL context when answering budgeting questions", () => {
    const context = buildAccountSummaryForRag(dataset, DEFAULT_FILTERS);
    const reply = simulateBankRagAssistant(
      "Como organizar meu orçamento mensal com base no meu perfil?",
      context
    );
    expect(reply.text).toContain("Contexto agregado aplicado");
    expect(reply.text).toContain("BRL");
    expect(reply.text).toContain("extrato bruto e PII não são enviados ao LLM");
    expect(reply.table?.some((row) => row.Indicador === "Entradas confirmadas")).toBe(true);
    const requestString = JSON.stringify(reply.ragTrace?.sampleRequest ?? {});
    expect(requestString).not.toContain("Mercado do Bairro");
    expect(requestString).not.toContain("Salário mensal");
  });

  it("blocks out-of-scope questions via guardrail without invoking the model", () => {
    const reply = simulateBankRagAssistant("Qual é a previsão do tempo para amanhã?");
    expect(reply.text).toContain("Guardrail acionado");
    expect(reply.ragTrace?.mode).toBe("simulated");
    expect(reply.ragTrace?.steps.some((step) => step.status === "guardrail")).toBe(true);
    expect(reply.ragTrace?.estimatedTokens.completion).toBe(0);
    expect(reply.ragTrace?.sampleResponse).toHaveProperty("status", "guardrail_blocked");
    expect(reply.ragTrace?.sampleResponse).toHaveProperty("modelInvoked", false);
  });
});
