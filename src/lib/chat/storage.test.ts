import { describe, expect, it } from "vitest";
import { sanitizeChatSessions } from "./storage";
import type { ChatSession } from "../../components/AssistantPanel";

const validSession: ChatSession = {
  id: "s1",
  title: "Teste",
  updatedAt: "2026-01-01T00:00:00.000Z",
  messages: [
    { id: "m1", role: "user", createdAt: "2026-01-01T00:00:00.000Z", text: "Olá" },
    {
      id: "m2",
      role: "assistant",
      createdAt: "2026-01-01T00:00:01.000Z",
      text: "Resposta",
      source: "demo",
      table: [{ Conta: "Corrente" }]
    }
  ]
};

describe("chat storage sanitizer", () => {
  it("accepts a well-formed session list", () => {
    const result = sanitizeChatSessions([validSession]);
    expect(result).toHaveLength(1);
    expect(result?.[0].messages).toHaveLength(2);
    expect(result?.[0].messages[1].source).toBe("demo");
    expect(result?.[0].messages[1].table).toEqual([{ Conta: "Corrente" }]);
  });

  it("returns null for empty, non-array or fully corrupt payloads", () => {
    expect(sanitizeChatSessions(null)).toBeNull();
    expect(sanitizeChatSessions("[]")).toBeNull();
    expect(sanitizeChatSessions([])).toBeNull();
    expect(sanitizeChatSessions([{ foo: "bar" }, 42, "x"])).toBeNull();
    expect(sanitizeChatSessions([{ id: 1, title: "x", updatedAt: "y", messages: [] }])).toBeNull();
  });

  it("drops corrupt messages and sessions without breaking valid ones", () => {
    const mixed = [
      {
        id: "ok",
        title: "Boa",
        updatedAt: "2026-01-01T00:00:00.000Z",
        messages: [
          { id: "a", role: "user", createdAt: "t", text: "pergunta" },
          { id: "b", role: "hacker", createdAt: "t", text: "inválido" },
          { role: "assistant", createdAt: "t" },
          null,
          { id: "c", role: "assistant", createdAt: "t2", text: "resposta", failed: true, retryText: "pergunta" }
        ]
      },
      { id: "sem-mensagens", title: "Vazia", updatedAt: "t", messages: [] },
      "lixo"
    ];
    const result = sanitizeChatSessions(mixed);
    expect(result).toHaveLength(1);
    expect(result?.[0].id).toBe("ok");
    expect(result?.[0].messages.map((message) => message.id)).toEqual(["a", "c"]);
    expect(result?.[0].messages[1].failed).toBe(true);
    expect(result?.[0].messages[1].retryText).toBe("pergunta");
  });

  it("caps messages per session at 200 keeping the most recent", () => {
    const many = Array.from({ length: 250 }, (_, index) => ({
      id: `m${index}`,
      role: "user" as const,
      createdAt: "t",
      text: `msg ${index}`
    }));
    const result = sanitizeChatSessions([{ ...validSession, messages: many }]);
    expect(result?.[0].messages).toHaveLength(200);
    expect(result?.[0].messages[0].id).toBe("m50");
    expect(result?.[0].messages.at(-1)?.id).toBe("m249");
  });

  it("preserves valid ragTrace and drops malformed ragTrace without discarding the message", () => {
    const validTrace = {
      mode: "simulated",
      endpoint: "POST /v1/assistant/rag",
      modelLabel: "Simulação local",
      totalLatencyMs: 250,
      estimatedTokens: { prompt: 12, context: 80, completion: 40 },
      steps: [
        { id: "guardrails", title: "Guardrails & PII", status: "ok", latencyMs: 20, detail: "OK" }
      ],
      citations: [
        {
          docId: "DOC-OF-01",
          title: "Open Finance",
          category: "Open Finance",
          version: "v2.4",
          updatedAt: "2026-09-12",
          score: 0.91,
          excerpt: "Resumo"
        }
      ],
      sampleRequest: { question: "O que é Open Finance?" },
      sampleResponse: { mode: "simulated" }
    };

    const result = sanitizeChatSessions([
      {
        ...validSession,
        messages: [
          { id: "m1", role: "assistant", createdAt: "t", text: "ok", source: "bank", ragTrace: validTrace },
          { id: "m2", role: "assistant", createdAt: "t2", text: "broken trace", source: "bank", ragTrace: { mode: "invalid" } }
        ]
      }
    ]);

    expect(result?.[0].messages[0].ragTrace?.mode).toBe("simulated");
    expect(result?.[0].messages[0].ragTrace?.citations[0].docId).toBe("DOC-OF-01");
    expect(result?.[0].messages[1].text).toBe("broken trace");
    expect(result?.[0].messages[1].ragTrace).toBeUndefined();
  });

  it("preserves valid highlights and filters out invalid ones", () => {
    const result = sanitizeChatSessions([
      {
        ...validSession,
        messages: [
          {
            id: "h1",
            role: "assistant",
            createdAt: "t",
            text: "Resumo",
            highlights: [
              { label: "Disponível BRL", value: "R$ 100,00", tone: "income" },
              { label: "Ruim", value: 123, tone: "invalid" }
            ]
          }
        ]
      }
    ]);
    expect(result?.[0].messages[0].highlights).toEqual([
      { label: "Disponível BRL", value: "R$ 100,00", tone: "income" }
    ]);
  });
});
