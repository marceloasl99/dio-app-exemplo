import { formatMoney } from "../finance/formatting";
import type { AssistantReply, RagAccountContext, RagCitation, RagStep } from "../finance/types";

interface KnowledgeDoc {
  docId: string;
  title: string;
  category: string;
  version: string;
  updatedAt: string;
  keywords: string[];
  excerpt: string;
  answer: string;
  table?: Array<Record<string, string>>;
}

export const BANK_KNOWLEDGE_BASE: KnowledgeDoc[] = [
  {
    docId: "DOC-OF-01",
    title: "Manual Open Finance Brasil — Consentimento e Escopo",
    category: "Open Finance",
    version: "v2.4",
    updatedAt: "2026-09-12",
    keywords: ["open finance", "consentimento", "escopo", "compartilhar", "autoriza", "pluggy", "plaid", "api", "revogar", "como funciona"],
    excerpt: "O compartilhamento de dados no Open Finance depende de consentimento explícito do cliente, com finalidade definida, prazo limitado e opção de revogação imediata no aplicativo da instituição.",
    answer: "O Open Finance permite compartilhar dados financeiros (contas, saldos, cartões e transações) entre instituições autorizadas mediante seu consentimento explícito [DOC-OF-01]. Você define o escopo e o prazo e pode revogar a autorização a qualquer momento, sem prejuízo dos demais serviços. Neste laboratório educacional, o Pluggy Docs MCP apoiou a consulta de conceitos e endpoints brasileiros (como `GET /v2/transactions`), enquanto a Plaid Sandbox fornece apenas dados fictícios de teste via API — nenhuma conta bancária real é conectada.",
    table: [
      { Pilar: "Consentimento", Regra: "Autorização explícita e revogável a qualquer momento" },
      { Pilar: "Escopo", Regra: "Somente os dados e produtos escolhidos (ex.: leitura de extrato)" },
      { Pilar: "Pluggy Docs MCP", Regra: "Documentação de referência (não acessa contas neste site)" },
      { Pilar: "Plaid Sandbox", Regra: "Laboratório internacional de dados sintéticos (somente leitura)" }
    ]
  },
  {
    docId: "DOC-CR-02",
    title: "Política de Crédito — Cheque Especial e Encargos",
    category: "Crédito",
    version: "v3.1",
    updatedAt: "2026-08-30",
    keywords: ["cheque especial", "juros", "limite", "encargos", "iof", "taxa", "negativo", "8%", "rotativo"],
    excerpt: "O cheque especial é uma linha emergencial de curto prazo. Para pessoa física e MEI, a taxa nominal de juros segue o teto regulatório de até 8% ao mês, acrescida de IOF conforme o valor e dias utilizados.",
    answer: "O cheque especial entra automaticamente quando o saldo da conta corrente não cobre um débito e há limite pré-aprovado [DOC-CR-02]. Os juros incidem apenas sobre o valor usado e pelos dias em que a conta ficou negativa, respeitando o teto regulatório de até 8% ao mês (para PF/MEI), além do IOF. Importante: limite de cheque especial não é dinheiro próprio — ele deve ser tratado como crédito emergencial e nunca somado ao saldo disponível.",
    table: [
      { Item: "Incidência", Detalhe: "Somente sobre o saldo utilizado e dias em descoberto" },
      { Item: "Teto regulatório (PF/MEI)", Detalhe: "Até 8% ao mês em juros nominais + IOF" },
      { Item: "Saldo vs. limite", Detalhe: "Limite é crédito de terceiros; não compõe seu patrimônio" },
      { Item: "Boa prática", Detalhe: "Use apenas em imprevistos e priorize quitar em poucos dias" }
    ]
  },
  {
    docId: "DOC-SEC-03",
    title: "Guia de Segurança Digital — Prevenção a Golpes e Tokens",
    category: "Segurança",
    version: "v4.0",
    updatedAt: "2026-10-02",
    keywords: ["golpe", "golpes", "fraude", "pix", "med", "seguranca", "segurança", "senha", "token", "credencial", "phishing", "cuidados"],
    excerpt: "O banco nunca solicita senha, código de verificação por SMS ou instalação de aplicativos de acesso remoto. Em caso de fraude via Pix, o cliente deve acionar o Mecanismo Especial de Devolução (MED).",
    answer: "Para se proteger contra golpes financeiros, desconfie de contatos com senso de urgência, nunca compartilhe senhas ou códigos de verificação e confirme links apenas nos canais oficiais [DOC-SEC-03]. Em situações de fraude envolvendo Pix, registre a contestação imediatamente para análise via MED (Mecanismo Especial de Devolução). Do ponto de vista técnico de Open Finance e APIs, credenciais (`PLAID_CLIENT_ID`, `PLAID_SECRET`, chaves de LLM) e `access_token` devem permanecer exclusivamente no backend — nunca no navegador, em logs ou no chat.",
    table: [
      { Sinal: "Urgência extrema / ameaça de bloqueio", Ação: "Encerre o contato e valide pelo app oficial" },
      { Sinal: "Pedido de senha, SMS ou acesso remoto", Ação: "Recuse: o banco nunca faz essa solicitação" },
      { Sinal: "Suspeita de golpe via Pix", Ação: "Acione contestação / MED e registre boletim" },
      { Sinal: "Integração de APIs", Ação: "Mantenha segredos e access_token fora do frontend" }
    ]
  },
  {
    docId: "DOC-BUD-04",
    title: "Educação Financeira — Organização do Orçamento Mensal",
    category: "Planejamento",
    version: "v1.9",
    updatedAt: "2026-09-18",
    keywords: ["orcamento", "orçamento", "organizar", "planejamento", "gastos", "economia", "poupar", "reserva", "perfil", "50/30/20", "mensal"],
    excerpt: "A regra 50/30/20 serve como referência educativa: 50% para despesas essenciais, 30% para estilo de vida e 20% para reserva e objetivos. Transferências entre contas próprias e dívidas devem ser separadas do consumo.",
    answer: "Para organizar seu orçamento mensal, comece separando entradas recorrentes, consumo confirmado, transferências internas e pagamentos de dívidas — assim você evita dupla contagem [DOC-BUD-04]. Como referência educativa, o método 50/30/20 sugere destinar 50% para essenciais, 30% para desejos e 20% para reserva/objetivos. Além disso, avalie cada moeda separadamente, sem somar saldos de BRL, USD e EUR sem conversão explícita.",
    table: [
      { Bloco: "Essenciais (50%)", Exemplos: "Moradia, alimentação básica, transporte, saúde" },
      { Bloco: "Estilo de vida (30%)", Exemplos: "Lazer, assinaturas, compras não essenciais" },
      { Bloco: "Objetivos (20%)", Exemplos: "Reserva de emergência e quitação antecipada de dívidas" }
    ]
  },
  {
    docId: "DOC-CARD-05",
    title: "Cartão de Crédito — Saldo Devedor, Limite e Fatura",
    category: "Cartões",
    version: "v2.2",
    updatedAt: "2026-09-05",
    keywords: ["cartao", "cartão", "credito", "crédito", "fatura", "divida", "dívida", "limite", "saldo", "diferenca", "diferença", "disponivel", "disponível"],
    excerpt: "Em cartões de crédito e empréstimos, o saldo atual representa dívida acumulada. O limite disponível indica quanto ainda pode ser contratado em crédito, e não dinheiro depositado pelo cliente.",
    answer: "A distinção entre saldo, dívida e limite evita erros graves de planejamento [DOC-CARD-05]: (1) em contas de depósito (corrente/poupança), o saldo disponível é dinheiro próprio; (2) no cartão de crédito, o saldo atual é a dívida (fatura/compras em aberto); (3) o limite disponível mostra apenas a margem restante de crédito. Quando a instituição não retorna um campo de disponibilidade, a interface correta exibe “Não informado” em vez de estimar ou inferir valores.",
    table: [
      { Conceito: "Saldo em conta corrente/poupança", Significado: "Dinheiro disponível do cliente (ativo)" },
      { Conceito: "Saldo no cartão / empréstimo", Significado: "Obrigação / dívida em aberto (passivo)" },
      { Conceito: "Limite disponível", Significado: "Margem de crédito ainda não utilizada — não é caixa" },
      { Conceito: "Campo ausente na API", Significado: "Exibir “Não informado”, sem inventar valor" }
    ]
  },
  {
    docId: "DOC-LGPD-06",
    title: "Privacidade, LGPD e Guardrails do Assistente com IA",
    category: "Governança & LGPD",
    version: "v1.6",
    updatedAt: "2026-10-10",
    keywords: ["lgpd", "privacidade", "dados", "ia", "rag", "llm", "guardrail", "guardrails", "auditoria", "pii", "protege", "proteger", "modelo"],
    excerpt: "No padrão bancário com RAG, o navegador nunca chama um LLM externo diretamente. A API aplica anonimização de PII, busca apenas trechos aprovados, usa agregados numéricos read-only e audita citações.",
    answer: "Em um banco real, o assistente com IA nunca recebe extratos brutos com dados pessoais nem roda com a chave do LLM no navegador [DOC-LGPD-06]. A API proprietária aplica cinco camadas: (1) guardrails de escopo e mascaramento de PII (CPF, conta, e-mail); (2) busca vetorial apenas em documentos institucionais aprovados e versionados; (3) injeção controlada de agregados numéricos read-only do usuário autenticado; (4) geração restrita (`temperature: 0.0`) obrigada a citar `[DOC-xxx]`; e (5) pós-validação e log de auditoria conforme LGPD.",
    table: [
      { Camada: "1. Guardrails & PII", Controle: "Allowlist de tópicos, filtro anti-prompt-injection e mascaramento" },
      { Camada: "2. Vector DB", Controle: "Documentos aprovados, versionados e com ACL por perfil" },
      { Camada: "3. Contexto Read-Only", Controle: "Apenas totais agregados por moeda — nunca tokens ou extrato bruto" },
      { Camada: "4. Geração & Auditoria", Controle: "Citação obrigatória [DOC-xxx], retenção controlada e log LGPD" }
    ]
  }
];

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function deterministicLatency(seed: string, min: number, spread: number): number {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = ((hash << 5) - hash + seed.charCodeAt(index)) | 0;
  }
  return min + (Math.abs(hash) % spread);
}

function scoreDoc(normalizedQuestion: string, doc: KnowledgeDoc): number {
  let hits = 0;
  for (const keyword of doc.keywords) {
    if (normalizedQuestion.includes(normalize(keyword))) {
      hits += keyword.includes(" ") ? 2 : 1;
    }
  }
  if (hits === 0) return 0.34;
  return Math.min(0.97, Number((0.68 + Math.min(hits, 5) * 0.058).toFixed(2)));
}

function estimateTokens(text: string): number {
  return Math.max(12, Math.ceil(text.length / 4));
}

export function simulateBankRagAssistant(
  question: string,
  accountContext?: RagAccountContext
): AssistantReply {
  const cleanQuestion = question.trim();
  const normalized = normalize(cleanQuestion);

  const ranked = BANK_KNOWLEDGE_BASE
    .map((doc) => ({ doc, score: scoreDoc(normalized, doc) }))
    .sort((left, right) => right.score - left.score);

  const best = ranked[0];
  const isOutOfScope = !best || best.score < 0.68;

  const latencyGuard = deterministicLatency(`guard:${normalized}`, 18, 17);
  const latencyVector = deterministicLatency(`vec:${normalized}`, 44, 34);
  const latencyContext = deterministicLatency(`ctx:${normalized}`, 22, 18);
  const latencyLlm = deterministicLatency(`llm:${normalized}`, 185, 110);
  const latencyAudit = deterministicLatency(`aud:${normalized}`, 14, 15);

  const sanitizedContextSummary = accountContext
    ? {
        periodLabel: accountContext.periodLabel,
        accountCount: accountContext.accountCount,
        confirmedCount: accountContext.confirmedCount,
        pendingCount: accountContext.pendingCount,
        currencies: accountContext.byCurrency.map((item) => ({
          currency: item.currency,
          inflowsCents: item.inflowsCents,
          outflowsCents: item.outflowsCents,
          expenseCents: item.expenseCents,
          topCategories: item.topCategories.map((cat) => cat.category)
        }))
      }
    : undefined;

  if (isOutOfScope) {
    const guardrailText =
      "Simulação RAG (Guardrail acionado): esta pergunta está fora da base de conhecimento aprovada do MatriX Bank. " +
      "Para evitar alucinações, o modelo externo NÃO foi invocado. Tente uma das perguntas institucionais sobre " +
      "Open Finance, cheque especial, cartão de crédito/limites, organização de orçamento, prevenção a golpes ou LGPD.";

    const steps: RagStep[] = [
      {
        id: "guardrails",
        title: "Guardrails & PII",
        status: "guardrail",
        latencyMs: latencyGuard,
        detail: "Pergunta fora da allowlist de tópicos bancários aprovados — pipeline encerrado antes da geração."
      },
      {
        id: "vector",
        title: "Embedding & Busca Vetorial",
        status: "ok",
        latencyMs: latencyVector,
        detail: `Melhor similaridade encontrada: ${Math.round((best?.score ?? 0) * 100)}% (abaixo do limiar mínimo de 68%).`
      },
      {
        id: "audit",
        title: "Auditoria & Resposta Segura",
        status: "ok",
        latencyMs: latencyAudit,
        detail: "Bloqueio registrado com motivo OUT_OF_SCOPE (0 tokens de LLM consumidos)."
      }
    ];

    const citations: RagCitation[] = ranked.slice(0, 3).map(({ doc, score }) => ({
      docId: doc.docId,
      title: doc.title,
      category: doc.category,
      version: doc.version,
      updatedAt: doc.updatedAt,
      score,
      excerpt: doc.excerpt
    }));

    const totalLatencyMs = steps.reduce((sum, step) => sum + step.latencyMs, 0);
    const sampleRequest = {
      endpoint: "POST /v1/assistant/rag",
      question: cleanQuestion,
      locale: "pt-BR",
      guardrails: { allowlistOnly: true, minSimilarity: 0.68, redactPii: true },
      accountContext: sanitizedContextSummary ?? null
    };
    const sampleResponse = {
      status: "guardrail_blocked",
      reason: "OUT_OF_SCOPE",
      citations: [],
      modelInvoked: false,
      text: guardrailText
    };

    return {
      text: guardrailText,
      ragTrace: {
        mode: "simulated",
        endpoint: "POST /v1/assistant/rag",
        modelLabel: "Guardrail pré-LLM (0 tokens gerados)",
        totalLatencyMs,
        estimatedTokens: { prompt: estimateTokens(cleanQuestion), context: 0, completion: 0 },
        steps,
        citations,
        sampleRequest,
        sampleResponse
      }
    };
  }

  const topCitations = ranked.slice(0, 3).map(({ doc, score }) => ({
    docId: doc.docId,
    title: doc.title,
    category: doc.category,
    version: doc.version,
    updatedAt: doc.updatedAt,
    score,
    excerpt: doc.excerpt
  }));

  let replyText = best.doc.answer;
  let replyTable = best.doc.table;

  const brlContext = accountContext?.byCurrency.find((item) => item.currency === "BRL");
  if (best.doc.docId === "DOC-BUD-04" && accountContext && brlContext) {
    const netCents = brlContext.inflowsCents - brlContext.outflowsCents;
    const commitmentPct = brlContext.inflowsCents > 0
      ? Math.round((brlContext.expenseCents / brlContext.inflowsCents) * 100)
      : 0;
    const topCatsLabel = brlContext.topCategories
      .map((cat) => `${cat.category} (${formatMoney(cat.amountCents, "BRL")})`)
      .join(", ");

    replyText =
      `${best.doc.answer}\n\n` +
      `Contexto agregado aplicado (somente totais em BRL no recorte ${accountContext.periodLabel}; extrato bruto e PII não são enviados ao LLM): ` +
      `entradas confirmadas de ${formatMoney(brlContext.inflowsCents, "BRL")}, consumo de ${formatMoney(brlContext.expenseCents, "BRL")} ` +
      `(${commitmentPct}% das entradas), resultado líquido de ${netCents >= 0 ? "+" : "−"}${formatMoney(Math.abs(netCents), "BRL")}` +
      `${topCatsLabel ? ` e maiores categorias em ${topCatsLabel}` : ""}. ` +
      `${accountContext.pendingCount} transação(ões) pendente(s) ficaram fora do cálculo.`;

    replyTable = [
      { Indicador: "Período agregado (BRL)", Valor: accountContext.periodLabel },
      { Indicador: "Entradas confirmadas", Valor: formatMoney(brlContext.inflowsCents, "BRL") },
      { Indicador: "Consumo confirmado", Valor: `${formatMoney(brlContext.expenseCents, "BRL")} (${commitmentPct}% das entradas)` },
      { Indicador: "Resultado líquido", Valor: `${netCents >= 0 ? "+" : "−"}${formatMoney(Math.abs(netCents), "BRL")}` },
      { Indicador: "Referência 50/30/20", Valor: "Essenciais 50% · Estilo de vida 30% · Reserva/Objetivos 20%" }
    ];
  }

  const finalReplyText = `${replyText}\n\n[Simulação local — nenhum servidor RAG ou API de LLM externa foi chamado.]`;

  const steps: RagStep[] = [
    {
      id: "guardrails",
      title: "Guardrails & PII",
      status: "ok",
      latencyMs: latencyGuard,
      detail: "Escopo aprovado, prompt injection não detectado e nenhum dado sensível (CPF/token) encontrado."
    },
    {
      id: "vector",
      title: "Embedding & Busca Vetorial",
      status: "ok",
      latencyMs: latencyVector,
      detail: `Top-3 trechos recuperados em ${BANK_KNOWLEDGE_BASE.length} docs institucionais (melhor score: ${Math.round(best.score * 100)}%).`
    },
    {
      id: "context",
      title: "Contexto Agregado Read-Only",
      status: "ok",
      latencyMs: latencyContext,
      detail: accountContext
        ? `Apenas totais agregados (${accountContext.byCurrency.length} moeda(s), ${accountContext.confirmedCount} confirmadas) anexados — sem extrato bruto.`
        : "Somente base institucional consultada (nenhum dado pessoal enviado)."
    },
    {
      id: "generation",
      title: "Geração Restrita (temp 0.0)",
      status: "ok",
      latencyMs: latencyLlm,
      detail: `Resposta restrita aos trechos [${topCitations.map((c) => c.docId).join(", ")}] com citação obrigatória.`
    },
    {
      id: "audit",
      title: "Pós-validação & Auditoria",
      status: "ok",
      latencyMs: latencyAudit,
      detail: "Citações conferidas, zero vazamento de credenciais e evento registrado em trilha simulada LGPD."
    }
  ];

  const contextText = topCitations.map((c) => c.excerpt).join(" ") + JSON.stringify(sanitizedContextSummary ?? {});
  const estimatedTokens = {
    prompt: estimateTokens(cleanQuestion),
    context: estimateTokens(contextText),
    completion: estimateTokens(finalReplyText)
  };
  const totalLatencyMs = steps.reduce((sum, step) => sum + step.latencyMs, 0);

  const sampleRequest = {
    endpoint: "POST /v1/assistant/rag",
    headers: {
      Authorization: "Bearer <jwt-sessao-usuario>",
      "Content-Type": "application/json"
    },
    body: {
      question: cleanQuestion,
      locale: "pt-BR",
      retrieval: { topK: 3, minSimilarity: 0.68, namespace: "matrix-policies-prod" },
      generation: { model: "llm-bancario-corporativo (simulado)", temperature: 0.0, requireCitations: true },
      accountContext: sanitizedContextSummary ?? null
    }
  };

  const sampleResponse = {
    mode: "simulated",
    requestId: `sim-${Math.abs(deterministicLatency(cleanQuestion, 10000, 89999))}`,
    model: "llm-bancario-corporativo (simulado)",
    latencyMs: totalLatencyMs,
    tokens: estimatedTokens,
    citations: topCitations.map((c) => ({ docId: c.docId, version: c.version, score: c.score })),
    text: replyText,
    table: replyTable ?? []
  };

  return {
    text: finalReplyText,
    table: replyTable,
    ragTrace: {
      mode: "simulated",
      endpoint: "POST /v1/assistant/rag",
      modelLabel: "Simulação local · Pipeline LLM + RAG (temp 0.0)",
      totalLatencyMs,
      estimatedTokens,
      steps,
      citations: topCitations,
      sampleRequest,
      sampleResponse
    }
  };
}
