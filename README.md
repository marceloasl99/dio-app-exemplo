<p align="center">
  <img src="public/matrix-bank-logo.svg" width="120" alt="Logo do MatriX Bank" />
</p>

<h1 align="center">MatriX Bank</h1>
<p align="center">
  <strong>Open Finance, assistente financeiro determinístico e simulação de API LLM + RAG</strong><br/>
  Entrega educacional do desafio <strong>DIO Academy</strong> (MCP com Pluggy Docs e Plaid Sandbox)
</p>

<p align="center">
  <a href="https://marceloasl99.github.io/dio-app-exemplo/"><img src="https://img.shields.io/badge/▶️%20Abrir%20demonstração-0d5e48?style=for-the-badge&logo=githubpages&logoColor=white" alt="Abrir demonstração" /></a>
  &nbsp;
  <a href="https://github.com/marceloasl99/dio-app-exemplo"><img src="https://img.shields.io/badge/📦%20Repositório-181717?style=for-the-badge&logo=github&logoColor=white" alt="Repositório" /></a>
</p>

<p align="center">
  <a href="https://marceloasl99.github.io/dio-app-exemplo/"><img src="https://img.shields.io/badge/demo-GitHub%20Pages-22272e?logo=githubpages&logoColor=white" alt="Demo" /></a>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Supabase-Edge%20Functions-3ECF8E?logo=supabase&logoColor=white" alt="Supabase" />
  <img src="https://img.shields.io/badge/Plaid-Sandbox-111111?logo=plaid&logoColor=white" alt="Plaid" />
  <img src="https://img.shields.io/badge/RAG%20%2F%20LLM-Simulador%20Transparente-6D28D9" alt="Simulador RAG" />
  <img src="https://img.shields.io/badge/tests-Vitest%20%2B%20Playwright-6E9F18" alt="Testes" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="Licença MIT" /></a>
</p>

> ⚠️ **Demonstração educacional somente.** O MatriX Bank não conecta contas bancárias reais, não movimenta dinheiro, não executa operações de escrita e não possui um servidor externo de LLM/RAG neste repositório. Todas as simulações e origens de dados são identificadas explicitamente na interface.

---

## 📑 Sumário

- [⚡ Avalie em 1 minuto](#-avalie-em-1-minuto)
- [🎯 Alinhamento completo com o Desafio DIO](#-alinhamento-completo-com-o-desafio-dio)
- [✨ Recursos de interface, UX e gráficos interativos](#-recursos-de-interface-ux-e-gráficos-interativos)
- [🧠 Arquitetura de integração com API externa de LLM + RAG](#-arquitetura-de-integração-com-api-externa-de-llm--rag)
- [🧪 Simulador RAG local (sem servidor externo)](#-simulador-rag-local-sem-servidor-externo)
- [🔌 Fontes de dados do assistente](#-fontes-de-dados-do-assistente)
- [🏗️ Arquitetura de segurança (Supabase + Plaid Sandbox)](#️-arquitetura-de-segurança-supabase--plaid-sandbox)
- [📊 Dados locais sintéticos](#-dados-locais-sintéticos)
- [⚙️ Executar, testar e validar localmente](#️-executar-testar-e-validar-localmente)
- [🚀 Configurar Supabase e Plaid Sandbox](#-configurar-supabase-e-plaid-sandbox)
- [📁 Estrutura do projeto](#-estrutura-do-projeto)
- [🔎 Papel dos MCPs e webhooks](#-papel-dos-mcps-e-webhooks)
- [⚠️ Limitações da demonstração](#️-limitações-da-demonstração)
- [📜 Licença](#-licença)

---

## ⚡ Avalie em 1 minuto

1. **Dashboard em abas** (`Resumo`, `Contas`, `Extrato`, `Análise`): altere o período para *Mês atual* ou *Últimos 3 meses*, veja KPIs, barras de utilização do limite do cartão e chips de filtros removíveis no extrato.
2. **Fluxo de caixa interativo**: alterne entre **Linhas** e **Barras**, passe o mouse sobre qualquer mês para inspecionar entradas, saídas, consumo, saldo líquido, taxa de economia e variação **MoM (%)**, e clique no mês para abrir o extrato filtrado.
3. **Painel de análises (7 gráficos)**: passe o mouse sobre categorias, fontes de entrada, estabelecimentos, barras anuais (clique para expandir os 12 meses), donut de moedas (por contagem de lançamentos — **sem somar moedas diferentes**), saldos/dívidas por conta e linha de 24 meses. Clique em uma categoria ou conta para aplicar *drill-down* direto no extrato.
4. **Assistente determinístico**: já abre em **Histórico fictício**. Teste *“Quais são meus três maiores padrões de gasto?”*, *“Ver minhas últimas transações”* ou *“Mostrar transações pendentes”*.
5. **Simulador RAG / LLM**: troque a fonte do assistente para **API do banco (RAG · Simulação)**, escolha uma pergunta institucional (ex.: *“Como organizar meu orçamento mensal com base no meu perfil?”*) ou teste o **guardrail** (*“Qual é a previsão do tempo para amanhã?”*). Depois expanda o painel **SIMULAÇÃO RAG** para inspecionar as 5 etapas do pipeline, citações `[DOC-xxx]`, latência, tokens estimados e o contrato JSON `Request / Response`.
6. **Plaid Sandbox (opcional)**: troque a fonte para **Plaid Sandbox (API)** para consultar a Edge Function publicada (requer variáveis Supabase + segredos Plaid configurados).

---

## 🎯 Alinhamento completo com o Desafio DIO

O material original da DIO (*MCP sem complicação — Open Finance com Pluggy e Plaid Sandbox*) combina **duas práticas MCP** e uma **extensão de interface (SDD)** com critérios rígidos de transparência financeira e segurança.

### Rastreabilidade das entregas

| Requisito da DIO | Status | Evidência neste repositório |
|---|---|---|
| **Prática 1 — Pluggy Docs MCP** (conceitos, Item/conta/transação, endpoints `GET /v2/transactions` e paginação por cursor) | **Documentado (fluxo de desenvolvimento)** | Usado durante o estudo/preparação para consultar a referência Pluggy. O site hospedado não executa o MCP nem chama a API de dados da Pluggy. |
| **Prática 2 — Plaid Sandbox MCP** (criar Item de teste, consultar contas, saldos e transações sem expor segredos) | **Separado do site + integrado via Edge Function** | O MCP local foi usado no ambiente de desenvolvimento. No site publicado, a Edge Function `plaid-sandbox-data` cria/reutiliza um Item Sandbox por sessão e consulta `/accounts/get` e `/transactions/get`. |
| **1. Listar contas, tipos e moedas** | **Concluído** | Aba *Contas*, painel de saldos/dívidas, chat local e chat Plaid. |
| **2. Saldo atual e disponível por conta** | **Concluído** | Valores ausentes são exibidos explicitamente como **“Não informado”** (ex.: disponibilidade de `EUR` e empréstimo). |
| **3. Separar dinheiro disponível, dívidas e limites** | **Concluído** | Ativos (corrente/poupança) e passivos (cartão/empréstimo) ficam em seções e cores distintas, com barra visual de uso do limite do cartão. |
| **4. Listar transações por período e conta** | **Concluído** | Extrato local com 7 filtros combináveis + chips removíveis; chat Plaid aceita conta por nome, tipo ou final do cartão. |
| **5. Mostrar as 5 transações mais recentes** | **Concluído** | Disponível no modo local e no modo Plaid Sandbox. |
| **6. Resumir movimentações por categoria** | **Concluído** | Aba *Análise*, painel *AnalyticsDashboard*, chat local e chat Plaid. |
| **7. Três padrões de gasto com evidência** | **Concluído** | `answerQuestion()` (modo local) e `answerSpendingPatterns()` (Edge Function Plaid) trazem total, participação %, nº de registros e exemplos de estabelecimentos. |
| **8. Responder apenas com base nos dados disponíveis** | **Concluído** | Campo de mensagem fixo (`Enter` envia, `Shift+Enter` quebra linha, bloqueia vazio), regras determinísticas para todas as categorias/contas no modo local/Plaid, mini cartões KPI (`highlights`) e guardrail de similaridade no simulador RAG. |
| **9. Nova conversa, histórico persistido e responsividade** | **Concluído** | `localStorage` sanitizado (`lib/chat/storage.ts`), perguntas rápidas sem scroll interno, desktop/tablet/mobile validados com Playwright. |
| **10. Perfil fictício, ajuda e exportação de extrato** | **Concluído** | Seções dedicadas de **Perfil** (dados simulados + consentimentos Open Finance), **Ajuda** (fluxo do sistema, regras DIO e FAQ), seleção de período **De / Até** e exportação em **CSV** (protegido contra fórmulas) e **JSON**. |
| **11. Critérios de honestidade financeira** | **Concluído** | Moedas **nunca** são somadas/convertidas (incluindo correção no donut por contagem de lançamentos); positivo = saída e negativo = entrada (convenção Plaid); pendentes excluídas dos totais confirmados; somente leitura. |
| **12. Credenciais fora do navegador** | **Concluído** | `PLAID_CLIENT_ID`, `PLAID_SECRET`, `access_token` e chave administrativa ficam somente na Edge Function / `public.plaid_items` com RLS fechado. |

> **Observação sobre escopo:** operações de escrita (pagamentos, transferências, contratação de crédito), webhooks e arquitetura para escala de produção estão explicitamente fora do escopo desta demonstração educacional.

---

## ✨ Recursos de interface, UX e gráficos interativos

- **Nova identidade visual (`MatriX Bank`)**: monograma geométrico **M** em duas fitas (platina e menta) com aro metálico menta-dourado, malha matricial sutil e diamante dourado em SVG (`src/components/MatrixLogo.tsx`, `public/matrix-bank-logo.svg` e `public/logo.svg`), com IDs únicos via `useId()` para evitar colisões no DOM.
- **3 temas persistidos** (*claro*, *oceano* e *noturno*) com alto contraste e variáveis CSS centralizadas.
- **Tipografia refinada e navegação clara**: sidebar destaca com precisão `Assistente`, `Contas e saldos`, `Extrato`, `Análises`, `Perfil` e `Ajuda`; card de perfil no rodapé da sidebar navega direto para a seção de dados fictícios.
- **Dashboard em 4 abas (`src/components/FinanceOverview.tsx`)**:
  - *Resumo*: KPIs, saldos por moeda e fluxo do período filtrado.
  - *Contas*: cartões de ativos e dívidas clicáveis (filtram o extrato) e barra visual de **% do limite utilizado** no cartão de crédito.
  - *Extrato*: seleção de **período rápido**, intervalo **De / Até**, mês, categoria, conta, moeda, status e busca, com **chips removíveis** e exportação do recorte filtrado em **CSV** (BOM UTF-8, separador `;`, proteção contra *formula injection*) e **JSON** (com resumo por moeda e aviso de dados fictícios).
  - *Análise*: top categorias com tooltip (total, %, ticket médio, contagem) e clique abrindo o extrato filtrado.
- **Fluxo de caixa mensal em 100% da largura (`src/components/MonthlyFlowPanel.tsx`)**:
  - Medição dinâmica via `ResizeObserver` para ocupar **100% da largura disponível** da página sem sobras laterais.
  - Alternância entre **Linhas** (com áreas em gradiente suave e eixo Y formatado) e **Barras** (com linhas de grade).
  - **Tooltip flutuante rico** em ambos os modos com clamp horizontal inteligente: entradas, saídas totais, consumo efetivo, saldo líquido, taxa de economia (`%`), variação de saídas vs mês anterior (**MoM %**) e contagem de registros.
  - Totalmente navegável por teclado (`tabIndex`, `Enter`/`Espaço`) e clique abrindo o extrato daquele mês.
- **Seções de Perfil fictício e Ajuda**:
  - `src/components/ProfileSection.tsx`: cadastro 100% simulado (*Marina Costa Oliveira — Cliente DIO*), CPF mascarado fictício, agência/conta ilustrativas, resumo de contas por moeda, preferências locais e quadro de consentimentos Open Finance (somente leitura).
  - `src/components/HelpSection.tsx`: passo a passo de uso, comparativo das 3 fontes de dados, regras financeiras da DIO e FAQ expansível.
- **Painel de análises ([AnalyticsDashboard.tsx](file:///C:/1/0-dio-projeto/1/src/components/AnalyticsDashboard.tsx))**:
  1. *Gastos por categoria* (ticket médio, %, maior estabelecimento, clicável para o extrato).
  2. *Fontes de entrada* (% das entradas, média mensal em 24 meses, créditos).
  3. *Maiores estabelecimentos* (categoria, ticket médio, %, compras).
  4. *Gastos por moeda (Donut honesto)* — tamanho das fatias baseado na **proporção de lançamentos de consumo** por moeda; hover mostra total e ticket médio **na moeda original**, sem soma ou conversão entre BRL/USD/EUR.
  5. *Gastos por ano (expansível para 12 meses)* — inclui comparação **YoY** (ex.: `2026 vs 2025`), taxa de economia e clique nos meses expandidos.
  6. *Saldos e dívidas por conta* — variação de 24 meses (abertura vs fechamento), uso do limite e clique para filtrar o extrato.
  7. *Evolução de 24 meses* — eixo Y, zonas de hover por coluna inteira, linha guia vertical, halos nos pontos e tooltip flutuante completo.
- **Chat completo e resiliente (`src/components/AssistantPanel.tsx`)**: campo de mensagem fixo (`Enter` envia, `Shift+Enter` quebra linha, bloqueia vazio), mini cartões KPI (`highlights`) e tabelas nas respostas, perguntas rápidas **sem scroll interno**, fonte e horário em cada resposta, botão **Copiar**, **Tentar novamente** em erros, *skeleton* de carregamento, limpeza de histórico com confirmação e persistência defensiva em `localStorage`.

---

## 🧠 Arquitetura de integração com API externa de LLM + RAG

Em um ambiente bancário real, **o navegador nunca deve chamar um modelo de linguagem (LLM) diretamente**. A abordagem segura e auditável é encapsular o pipeline em uma **API proprietária do banco** que controla autenticação, privacidade, recuperação de documentos aprovados e validação das citações.

```mermaid
sequenceDiagram
    autonumber
    actor Cliente as Cliente (SPA React)
    participant API as API do Banco (POST /v1/assistant/rag)
    participant Guard as Guardrails & PII Redaction
    participant Vector as Vector DB (Políticas Versionadas)
    participant ReadOnly as Serviço Financeiro Read-Only
    participant LLM as LLM Externo (temp = 0.0)
    participant Audit as Pós-validação & Log LGPD

    Cliente->>API: { question, accountContext? } + JWT da sessão
    API->>Guard: Valida allowlist, prompt injection e mascara PII
    alt Fora do escopo ou tentativa de injeção
        Guard-->>API: status = guardrail_blocked (0 tokens)
        API-->>Cliente: Resposta segura sem invocar LLM
    else Pergunta aprovada
        API->>Vector: Embedding + busca vetorial top-K (minSimilarity >= 0.68)
        Vector-->>API: Trechos aprovados + metadata [docId, version, score]
        API->>ReadOnly: Consulta somente agregados por moeda (sem extrato bruto/tokens)
        ReadOnly-->>API: Totais numéricos e top categorias
        API->>LLM: Prompt restrito aos trechos + agregados (citação obrigatória)
        LLM-->>API: Rascunho de resposta + referências [DOC-xxx]
        API->>Audit: Confere citações, bloqueia vazamento de segredos e grava auditoria
        Audit-->>Cliente: { text, table?, ragTrace }
    end
```

### Por que essa arquitetura é recomendada para bancos

| Camada | Responsabilidade técnica | Benefício de negócio e conformidade |
|---|---|---|
| **1. Gateway & JWT** | Autentica o usuário, aplica *rate limit* e quotas por sessão. | Chaves do provedor de LLM e do Vector DB nunca chegam ao bundle do navegador. |
| **2. Guardrails & PII** | Detecta *prompt injection*, aplica *allowlist* de tópicos e mascara CPF, número de conta, e-mail e telefones. | Reduz superfície de ataque e evita envio de dados pessoais desnecessários ao modelo externo. |
| **3. Vector DB versionado** | Indexa apenas políticas, FAQs e manuais aprovados pelo Jurídico/Compliance, com `docId`, `version` e `updatedAt`. | Respostas auditáveis, fáceis de atualizar quando uma regra ou taxa muda. |
| **4. Contexto agregado read-only** | Injeta **somente totais por moeda e top categorias** (ver `buildAccountSummaryForRag()`), nunca descrições individuais, `access_token` ou PII. | Menor custo de tokens, menor latência e menor risco de vazamento. |
| **5. Geração restrita** | Chama o LLM com `temperature: 0.0`, instrução de responder exclusivamente a partir dos chunks recuperados e exigência de citação `[DOC-xxx]`. | Minimiza alucinações e mantém rastreabilidade jurídica. |
| **6. Pós-validação & Auditoria** | Confere se cada citação existe nos chunks recuperados, filtra termos proibidos e registra evento LGPD com *requestId*, latência e contagem de tokens. | Suporta auditoria interna e governança de IA. |

### Contrato JSON esperado (`POST /v1/assistant/rag`)

**Request**
```json
{
  "question": "Como organizar meu orçamento mensal com base no meu perfil?",
  "accountContext": {
    "periodLabel": "01/01/2025 a 31/12/2026",
    "accountCount": 6,
    "confirmedCount": 501,
    "pendingCount": 3,
    "byCurrency": [
      {
        "currency": "BRL",
        "inflowsCents": 23050400,
        "outflowsCents": 13500000,
        "expenseCents": 9800000,
        "topCategories": [
          { "category": "Moradia", "amountCents": 5167200, "count": 72 }
        ]
      }
    ]
  }
}
```
*(Os valores numéricos acima são ilustrativos do formato; o app envia os agregados reais calculados sobre o filtro ativo.)*

**Response**
```json
{
  "text": "Resposta fundamentada citando [DOC-BUD-04]...",
  "table": [
    { "Indicador": "Referência 50/30/20", "Valor": "Essenciais 50% · Estilo de vida 30% · Reserva 20%" }
  ],
  "ragTrace": {
    "mode": "live",
    "endpoint": "POST /v1/assistant/rag",
    "modelLabel": "llm-bancario-corporativo",
    "totalLatencyMs": 318,
    "estimatedTokens": { "prompt": 16, "context": 284, "completion": 142 },
    "steps": [
      { "id": "guardrails", "title": "Guardrails & PII", "status": "ok", "latencyMs": 24, "detail": "Escopo aprovado." }
    ],
    "citations": [
      {
        "docId": "DOC-BUD-04",
        "title": "Educação Financeira — Organização do Orçamento Mensal",
        "category": "Planejamento",
        "version": "v1.9",
        "updatedAt": "2026-09-18",
        "score": 0.91,
        "excerpt": "A regra 50/30/20 serve como referência educativa..."
      }
    ],
    "sampleRequest": {},
    "sampleResponse": {}
  }
}
```

---

## 🧪 Simulador RAG local (sem servidor externo)

Como este repositório **não hospeda um servidor RAG nem consome uma API de LLM externa**, foi criado um simulador determinístico e transparente em [src/lib/rag/bankAssistantSim.ts](file:///C:/1/0-dio-projeto/1/src/lib/rag/bankAssistantSim.ts):

- **Base institucional fictícia (`BANK_KNOWLEDGE_BASE`)**: 6 documentos versionados cobrindo Open Finance (`DOC-OF-01`), Cheque Especial (`DOC-CR-02`), Prevenção a Golpes/Tokens (`DOC-SEC-03`), Orçamento Mensal (`DOC-BUD-04`), Cartão/Dívida/Limite (`DOC-CARD-05`) e Privacidade/LGPD/Guardrails (`DOC-LGPD-06`).
- **Recuperação determinística**: calcula pontuação por palavras-chave normalizadas e devolve os **top-3 chunks** com score de similaridade (`0.68` como limiar mínimo).
- **Guardrail demonstrável**: perguntas fora do escopo (ex.: *“Qual é a previsão do tempo para amanhã?”*) acionam `status: "guardrail"`, encerram antes da etapa de geração e consomem **0 tokens**.
- **Contexto agregado seguro**: na pergunta de orçamento, o simulador lê `buildAccountSummaryForRag(dataset, filters)` — demonstrando que apenas totais em BRL (sem descrições individuais, sem PII e sem tokens) chegam à camada de geração.
- **Inspetor visual no chat**: cada resposta RAG exibe o selo **`SIMULAÇÃO RAG`**, painel expansível com etapas, latência simulada, tokens estimados, cartões de citação e visualização do contrato JSON `Request / Response`.
- **Troca imediata para produção/API real**: basta definir `VITE_BANK_ASSISTANT_URL=https://sua-api.exemplo.com/v1/assistant/rag` no build do frontend. Em [src/lib/supabase/client.ts](file:///C:/1/0-dio-projeto/1/src/lib/supabase/client.ts), `askBankAssistant()` passa automaticamente a executar `POST` real (com timeout de 15s) e exibir o selo **`API RAG LIVE`**.

---

## 🔌 Fontes de dados do assistente

| Fonte | Implementação | Comportamento |
|---|---|---|
| **Histórico fictício** | `answerQuestion()` em [calculations.ts](file:///C:/1/0-dio-projeto/1/src/lib/finance/calculations.ts) | Ativo por padrão; respostas 100% determinísticas no navegador sobre o JSON local. |
| **Plaid Sandbox (API)** | Edge Function [plaid-sandbox-data/index.ts](file:///C:/1/0-dio-projeto/1/supabase/functions/plaid-sandbox-data/index.ts) | Sob demanda via sessão anônima Supabase; erros são exibidos sem trocar silenciosamente para dados locais. |
| **API do banco (RAG)** | `askBankAssistant()` em [client.ts](file:///C:/1/0-dio-projeto/1/src/lib/supabase/client.ts) + [bankAssistantSim.ts](file:///C:/1/0-dio-projeto/1/src/lib/rag/bankAssistantSim.ts) | Usa **Simulação RAG local** quando `VITE_BANK_ASSISTANT_URL` não está definida, ou faz `POST` real quando configurada. |

---

## 🏗️ Arquitetura de segurança (Supabase + Plaid Sandbox)

```text
Navegador (React / GitHub Pages)
  ├─ Histórico local fictício ──► cálculos determinísticos no cliente
  ├─ API do banco (RAG) ────────► Simulação RAG local (ou POST para VITE_BANK_ASSISTANT_URL)
  └─ Plaid Sandbox (API) ───────► Sessão anônima Supabase ──► Edge Function plaid-sandbox-data
                                    ├─ valida origem (CORS allowlist) e JWT
                                    ├─ cria/reutiliza Item Sandbox por auth.uid() (renova antes de 25 dias)
                                    ├─ lê credenciais PLAID_* apenas de segredos server-side
                                    ├─ armazena access_token em public.plaid_items (RLS fechado p/ anon/authenticated)
                                    ├─ timeout de 20s por chamada Plaid / deadline total de 45s
                                    └─ agrega e devolve apenas resposta resumida (sem access_token nem item_id)
```

- O frontend recebe apenas variáveis públicas (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e opcionalmente `VITE_BANK_ASSISTANT_URL`).
- `PLAID_CLIENT_ID`, `PLAID_SECRET` e a chave administrativa do Supabase permanecem exclusivamente nos segredos server-side.
- A paginação em `/transactions/get` respeita um teto de segurança de 5.000 transações por consulta.
- As respostas distinguem explicitamente **créditos/devoluções**, **saídas confirmadas**, **transferências internas**, **pagamentos de dívida** e **pendências**.

---

## 📊 Dados locais sintéticos

O arquivo [src/data/financial-demo.json](file:///C:/1/0-dio-projeto/1/src/data/financial-demo.json) é gerado deterministicamente por [scripts/generate-financial-demo.mjs](file:///C:/1/0-dio-projeto/1/scripts/generate-financial-demo.mjs):

| Indicador | Valor |
|---|---|
| Período | `01/01/2025` a `31/12/2026` (24 meses completos) |
| Contas | 6 contas em `BRL`, `USD` e `EUR` (4 ativos e 2 passivos) |
| Movimentações | 504 registros (21 por mês) |
| Pendências | 3 registros (exibidos à parte dos totais confirmados) |
| Reconciliação | Saldo de fechamento = abertura ± movimentações confirmadas |

Para regenerar o dataset:

```bash
npm run generate:data
npm test
```

---

## ⚙️ Executar, testar e validar localmente

Requisitos: **Node.js 22+** e **npm**.

```bash
npm ci
npm run dev
```

Validações completas:

```bash
npx tsc -b          # checagem estrita de tipos TypeScript
npm test            # testes unitários (Vitest): cálculos, storage e simulador RAG
npm run test:ui     # smoke test responsivo desktop/mobile (Playwright)
npm run build       # build padrão de produção
npm run build -- --mode github-pages
```

O workflow [.github/workflows/pages.yml](file:///C:/1/0-dio-projeto/1/.github/workflows/pages.yml) executa `tsc -b`, `npm test` e `npm run build -- --mode github-pages` antes de publicar no GitHub Pages. O smoke test Playwright roda localmente (`npm run test:ui`) cobrindo desktop (`1440×1000`), hover de tooltips, expansão anual, simulador RAG/guardrail, chips de filtros e layout mobile (`390×844`) sem overflow horizontal.

---

## 🚀 Configurar Supabase e Plaid Sandbox

1. Crie um projeto Supabase e ative **Anonymous Sign-Ins** em *Authentication → Sign In / Providers*.
2. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas **Variables** do GitHub Actions (ou em `.env.local` localmente — nunca versionado).
3. Opcionalmente, defina `VITE_BANK_ASSISTANT_URL` caso possua uma API real implementando o contrato `POST /v1/assistant/rag`.
4. Configure `PLAID_CLIENT_ID`, `PLAID_SECRET` (credenciais **Sandbox**) e `ALLOWED_ORIGINS` nos segredos da Edge Function.
5. Aplique a migration e publique a função:

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
npx supabase functions deploy plaid-sandbox-data
```

> Nunca adicione chaves reais em arquivos `.env.example`, no bundle frontend ou no repositório. Se alguma credencial foi exposta em testes, revogue e gere outra no painel da Plaid.

---

## 📁 Estrutura do projeto

```text
public/
  matrix-bank-logo.svg                    Novo logo SVG premium (README e favicon)
  logo.svg                                Espelho do novo logo SVG
scripts/
  generate-financial-demo.mjs             Gerador determinístico do dataset sintético
src/
  App.tsx                                 Composição, estado global, temas e drill-down entre painéis
  styles.css                              Sistema visual, 3 temas, tooltips flutuantes e estilos RAG
  vite-env.d.ts                           Tipagem de variáveis VITE_* (inclui VITE_BANK_ASSISTANT_URL)
  components/
    AnalyticsDashboard.tsx                7 gráficos interativos responsivos com tooltips e drill-down
    AssistantPanel.tsx                    Chat com composer, perguntas sem scroll e inspetor RAG
    FinanceOverview.tsx                   Dashboard em 4 abas, De/Até, exportação CSV/JSON e medidor de limite
    HelpSection.tsx                       Central de ajuda, regras financeiras DIO e FAQ
    MatrixLogo.tsx                        Logo SVG premium em React com IDs únicos (useId)
    MonthlyFlowPanel.tsx                  Fluxo mensal 100% largura (linhas/barras), eixo Y e tooltip MoM
    PlaidSandboxPanel.tsx                 Painel de consulta manual (somente leitura) Plaid Sandbox
    ProfileSection.tsx                    Perfil/dados fictícios do cliente e consentimentos Open Finance
  data/
    financial-demo.json                   6 contas e 504 transações sintéticas (2025–2026)
  lib/
    chat/storage.ts (+ .test.ts)          Persistência defensiva e sanitização de highlights/ragTrace
    finance/calculations.ts (+ .test.ts)  Filtros De/Até, categorias/contas, padrões e agregador RAG
    finance/exportStatement.ts (+ .test.ts) Exportação CSV/JSON com guarda contra formula injection
    finance/formatting.ts                 Formatação pt-BR de moedas e datas
    finance/types.ts                      Tipos financeiros e contratos RAG
    plaid/types.ts                        Tipos das respostas Plaid Sandbox
    rag/bankAssistantSim.ts (+ .test.ts)  Base institucional fictícia e simulador LLM + RAG
    supabase/client.ts                    Sessão anônima, Edge Function e askBankAssistant()
supabase/
  config.toml                             Configuração da Edge Function (verify_jwt = true)
  functions/plaid-sandbox-data/index.ts   Backend protegido Plaid Sandbox
  migrations/20261230171500_plaid_items.sql Tabela plaid_items com RLS restrito a service_role
tests/
  ui-smoke.cjs                            Smoke test Playwright (desktop e mobile)
```

---

## 🔎 Papel dos MCPs e webhooks

- **Pluggy Docs MCP** (`https://mcp.pluggy.ai/mcp`): usado no fluxo de desenvolvimento para estudar conceitos (Item, Conta, Transação) e endpoints (`GET /v2/transactions`, paginação por cursor). Não é chamado pelo navegador.
- **Plaid Sandbox MCP**: usado no fluxo de desenvolvimento para criar um Item de teste e consultar dados sintéticos. O site publicado não roda MCP no browser — consome a API Sandbox via Supabase Edge Function.
- **Webhooks**: fora do escopo desta demonstração sob demanda. Em produção, recomenda-se migrar de `/transactions/get` para `/transactions/sync` orientado por webhooks (`SYNC_UPDATES_AVAILABLE`).

---

## ⚠️ Limitações da demonstração

Este projeto demonstra uma experiência completa de avaliação educacional, **não uma arquitetura de produção bancária**. Para operar em escala real seriam necessários: autenticação forte (OIDC/MFA), Plaid Link ou Open Finance Brasil homologado, sincronização incremental com `/transactions/sync`, banco relacional indexado por cliente, cofre de segredos/KMS, observabilidade distribuída, testes de carga, políticas de retenção LGPD e homologação formal de segurança e compliance.

---

## 📜 Licença

Distribuído sob a licença **MIT** — consulte [LICENSE](LICENSE) para mais detalhes.
