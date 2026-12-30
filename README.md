<p align="center">
  <img src="public/logo.svg" width="110" alt="Logo do MatriX Bank" />
</p>

<h1 align="center">MatriX Bank</h1>
<p align="center"><strong>Open Finance e assistente financeiro</strong><br/>Demonstração educacional do desafio DIO</p>

<p align="center">
  <a href="https://marceloasl99.github.io/dio-app-exemplo/"><img src="https://img.shields.io/badge/▶️%20Abrir%20demonstração-0e6b52?style=for-the-badge&logo=githubpages&logoColor=white" alt="Abrir demonstração" /></a>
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
  <img src="https://img.shields.io/badge/tests-Vitest%20%2B%20Playwright-6E9F18" alt="Testes" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="Licença MIT" /></a>
</p>

<p align="center">Aplicação educacional criada para a entrega do projeto <strong>DIO</strong>. O MatriX Bank combina um histórico financeiro fictício de dois anos com um chat que pode responder usando esse conjunto local ou consultar, sob demanda, a <strong>Plaid Sandbox</strong> por meio de uma <strong>Supabase Edge Function</strong>.</p>

> ⚠️ **Demonstração somente.** Não conecta contas bancárias reais, não movimenta dinheiro e não deve ser apresentada como um serviço financeiro de produção.

---

## 📑 Conteúdo

- [🚀 Demonstração](#-demonstração)
- [🎯 Objetivo e escopo da entrega](#-objetivo-e-escopo-da-entrega)
- [🧭 Como usar](#-como-usar)
- [🤖 Assistente: perguntas predefinidas e caminho para RAG](#-assistente-perguntas-predefinidas-e-caminho-para-rag)
- [🧪 Histórico local de demonstração](#-histórico-local-de-demonstração)
- [🏗️ Arquitetura e segurança](#️-arquitetura-e-segurança)
- [⚙️ Executar e validar localmente](#️-executar-e-validar-localmente)
- [🔌 Configurar Supabase e Plaid Sandbox](#-configurar-supabase-e-plaid-sandbox)
- [📁 Organização do código](#-organização-do-código)
- [🔎 MCPs e webhooks](#-mcps-e-webhooks)
- [📄 Tecnologias](#-tecnologias)
- [📜 Licença](#-licença)

---

## 🚀 Demonstração

O projeto é uma SPA React/TypeScript publicada no GitHub Pages. O painel financeiro usa dados sintéticos locais; no assistente, escolha a fonte **Histórico fictício**, **Plaid Sandbox (API)** ou **API do banco (RAG)** e selecione uma das perguntas predefinidas. Não há texto livre nem IA generativa: cada resposta é calculada por regras determinísticas ou pela API escolhida.

### ⚡ Como avaliar em 1 minuto

1. **Dashboard**: na aba *Resumo*, troque o período para *Mês atual* ou *Últimos 3 meses* e veja saldos, KPIs e o gráfico de fluxo reagirem.
2. **Abas e filtros**: abra *Contas*, *Extrato* (filtre por mês, categoria, conta e moeda) e *Análise* (top categorias com barras de participação).
3. **Análises**: role até *Painel de análises* e passe o mouse sobre barras, donut e linhas — cada tooltip mostra valores, percentuais e registros.
4. **Assistente local**: no chat (já abre em *Histórico fictício*), clique numa pergunta agrupada como *Quanto gastei com alimentação?* — a resposta traz fonte e horário; use **Copiar** ou **Tentar novamente** se houver erro.
5. **Plaid Sandbox (opcional)**: troque a fonte para *Plaid Sandbox (API)* e pergunte *Mostrar o extrato da conta corrente* — requer Supabase + Plaid configurados (seção abaixo).

### ✨ Principais recursos

- 💬 **Assistente por perguntas predefinidas agrupadas por tema** com histórico persistido no navegador, metadados de fonte/horário em cada resposta, botões de copiar e tentar novamente — sem texto livre e sem IA generativa
- 🏦 **Dashboard em abas** (Resumo, Contas, Extrato, Análise) com períodos predefinidos (mês atual, últimos 3/12 meses, ano atual, todo o período) e extrato filtrável por mês, categoria, conta, moeda e status
- 🎨 **Três temas visuais** (claro, oceano e noturno) com persistência no navegador
- 🪪 **Identidade visual própria**: logo SVG do MatriX Bank usado na interface e como favicon
- 📊 **Painel de análises interativo**: gastos por categoria, fontes de entrada, maiores estabelecimentos, gastos por ano, distribuição por moeda (donut) e saldos por conta — tudo com tooltips no hover e seletor de moeda
- 📊 **Dados fictícios determinísticos**: 6 contas e 504 transações em 24 meses, regeneráveis por script
- 🔌 **Integração Plaid Sandbox sob demanda**: contas, saldos, extrato por conta/período, gastos por categoria e três padrões de gasto com evidência
- 🔒 **Segurança por desenho**: credenciais Plaid e chaves administrativas somente na Edge Function; tokens fora do navegador
- 🧪 **Qualidade**: testes unitários (Vitest), smoke test responsivo (Playwright) e build validado em CI

## 🎯 Objetivo e escopo da entrega

O material original da DIO tem duas partes relacionadas, mas diferentes:

1. **Exercício de MCP:** usar o Pluggy Docs MCP para consultar conceitos e endpoints; depois usar o Plaid Sandbox MCP para criar um Item fictício, consultar contas, saldos e transações pela API e explicar os resultados sem expor credenciais.
2. **Extensão de interface:** criar uma experiência bancária responsiva com chat em português, contas, saldos e transações. A especificação propõe começar com dados de demonstração e, depois, ativar consultas de leitura pela API em um backend protegido. Não pede operações bancárias de escrita nem webhook nesta primeira versão.

Esta entrega implementa a interface diretamente neste repositório, sem Lovable, e mantém separado o fluxo de MCP usado no ambiente de desenvolvimento do fluxo web hospedado.

### 📋 O que foi pedido e o estado atual

| Parte do pedido | Situação | O que existe neste projeto |
|---|---|---|
| Consultar a documentação Pluggy com o MCP | **Feito no fluxo de desenvolvimento** | Pluggy Docs MCP foi usado como fonte de documentação; o site não chama a API da Pluggy. |
| Criar Item e consultar dados com Plaid Sandbox MCP | **Feito no fluxo de desenvolvimento; separado do site** | O MCP local foi configurado/usado durante a preparação. O site hospedado não executa MCP local: cria/reutiliza um Item Sandbox pela API Plaid dentro da Edge Function. |
| Interface de chat bancário, responsiva, contas/saldos/extrato e histórico | **Feito** | Aplicação React/TypeScript publicada no GitHub Pages; sem Lovable. |
| Começar em modo fictício e identificar os dados como demonstração | **Feito** | O histórico local contém 6 contas e 504 transações fictícias em 24 meses; fica identificado como tal e separado da Plaid Sandbox. |
| Consulta API sob demanda, sem credenciais no navegador | **Feito para intenções limitadas** | O chat consulta contas/saldos, cinco transações recentes, gastos por alimentação/transporte e resumo por categoria. O backend pagina, agrega e mantém os tokens fora da resposta do chat. |
| Informar período, moeda e tratamento de pendências | **Feito** | O chat informa o intervalo, não converte moedas e exclui pendências dos gastos confirmados. |
| Explicar três padrões de gasto em linguagem simples, com evidência | **Feito** | O chat Plaid identifica os três maiores padrões de consumo por moeda, com total de saídas, participação, quantidade de registros e exemplos de estabelecimentos que sustentam cada padrão. |
| Consultar qualquer extrato por período e conta | **Feito para o recorte pedido** | O extrato local tem filtros por período e conta. No chat Plaid é possível pedir o extrato de um período e de uma conta específica (por nome, tipo como corrente/poupança/cartão ou final do cartão); a resposta lista até 50 transações mais recentes do recorte, sempre dentro da sessão do próprio usuário. |
| Responder livremente como uma IA generativa | **Removido por decisão de escopo** | O assistente usa apenas perguntas predefinidas com respostas determinísticas ou vindas de API. Não há modelo de linguagem nem texto livre no cliente. |
| Operações de escrita, webhooks e escala de produção | **Fora do escopo atual** | Não há pagamentos, transferências, webhooks ou garantia de capacidade para um milhão de clientes; são explicitamente separados da demonstração educacional. |

O fluxo de MCP de desenvolvimento e a integração do site são evidências distintas: o site não recebe o token criado pelo MCP. Para funcionar no GitHub Pages, ele cria/reutiliza um Item Sandbox próprio por sessão e chama a API pelo Supabase.

### O que falta para completar a extensão

- Preparar/selecionar dados Sandbox que demonstrem categorias relevantes. A Sandbox pode não ter registros para uma categoria perguntada; em uma consulta publicada, “transporte” não teve correspondências e a resposta correta foi zero, sem inventar gastos.
- Se a avaliação exigir comprovação das etapas MCP na própria entrega, anexar evidências não sensíveis da consulta Pluggy e da criação/consulta Plaid feita no cliente MCP. O site não substitui nem hospeda esses servidores.
- A fonte **API do banco (RAG)** é intencionalmente um placeholder: exige uma API própria que não faz parte desta entrega. O contrato de integração está documentado na seção “Assistente: perguntas predefinidas e caminho para RAG”.

O que já foi publicado e validado: GitHub Pages, Supabase Edge Function e migration de armazenamento protegido de Items. Os testes unitários, smoke test desktop/mobile e build passaram; também foi feita uma consulta ponta a ponta pelo chat publicado.

### Sobre a escolha de ferramentas

O protótipo foi desenvolvido diretamente neste repositório, sem usar o Lovable. O **GitHub** guarda o código e publica o frontend; o **Supabase** autentica a sessão de demonstração e executa chamadas server-side; a **Plaid Sandbox** fornece instituições, contas e transações sintéticas. No trabalho de desenvolvimento, o **Pluggy Docs MCP** foi usado para documentação e o **Plaid Sandbox MCP** para preparar/consultar dados de teste. Nenhum desses servidores MCP é executado pelo site hospedado.

## 🧭 Como usar

No topo do chat, selecione a fonte:

| Fonte | De onde vêm os dados | Exemplos |
|---|---|---|
| Histórico fictício | JSON de demonstração empacotado com o frontend; respostas calculadas no navegador | “Mostrar minhas contas”; “Comparar os gastos por categoria em 2025 e 2026” |
| Plaid Sandbox (API) | Item de teste associado à sessão no backend Supabase; consultado ao enviar cada pergunta | “Quanto gastei com transporte nos últimos 12 meses?”; “Mostrar o extrato da conta corrente”; “Três maiores padrões de gasto” |
| API do banco (RAG) | API própria configurada via `VITE_BANK_ASSISTANT_URL`; desabilitada quando não configurada | Perguntas conceituais sobre produtos e segurança |

O modo Plaid dá suporte a consultas de contas/saldos, últimas transações, extrato por período e conta, três maiores padrões de gasto com evidência, gastos com **transporte** ou **alimentação**, e resumo por categoria. “Últimos 12 meses”/“último ano” significa janela móvel de 365 dias; “ano passado” significa ano-calendário anterior; uma pergunta sem período usa os últimos 90 dias. O backend também aceita um ano explícito. A resposta inclui o intervalo consultado e não converte moedas.

O chat Plaid devolve totais e tabelas resumidas, não envia todo o extrato ao navegador. A seção separada **Consultar Plaid Sandbox** pode mostrar até 100 transações recentes para inspeção manual. Erros da API são apresentados como erro; a aplicação não troca silenciosamente para os dados locais.

## 🤖 Assistente: perguntas predefinidas e caminho para RAG

O assistente **não é uma IA generativa** e não aceita texto livre: o usuário escolhe perguntas prontas e a interface mostra a resposta no histórico da conversa. Isso é deliberado — elimina alucinações, mantém as respostas auditáveis e compatível com os requisitos de um banco.

### Fontes de resposta

| Fonte | Implementação | Estado |
|---|---|---|
| Histórico fictício | `answerQuestion()` em `src/lib/finance/calculations.ts` — regras determinísticas sobre o JSON local | Ativo |
| Plaid Sandbox | Edge Function `plaid-sandbox-data` — intents limitadas com agregação server-side | Ativo (requer Supabase + Plaid configurados) |
| API do banco (RAG) | `askBankAssistant()` em `src/lib/supabase/client.ts` — POST `{ "question": string }` para `VITE_BANK_ASSISTANT_URL`, resposta `{ "text": string, "table"?: [...] }` | **Placeholder** — a opção fica desabilitada até a URL ser configurada; neste projeto a API não existe e nada é chamado |

### Por que uma API própria em vez de LLM direto no navegador

Para um banco, o caminho mais seguro e eficiente é expor **uma API proprietária** que encapsula o RAG, em vez de chamar um modelo genérico do cliente:

- **Menos tokens, resposta rápida**: a API recebe só a pergunta predefinida, recupera o contexto necessário na base de conhecimento e devolve uma resposta curta já formatada — sem enviar o histórico inteiro da conversa ao modelo.
- **Sem alucinação por contrato**: o RAG responde somente com base em documentos aprovados (políticas, FAQs, manuais de produto); guardrails na API rejeitam perguntas fora do escopo antes de qualquer geração.
- **Contexto do banco**: system prompt e base vetorial contêm terminologia, produtos e políticas específicas da instituição, em português.
- **Segurança**: credenciais do provedor de LLM, chaves de busca vetorial e rate limiting ficam no servidor — nunca no bundle do frontend. O navegador só conhece `VITE_BANK_ASSISTANT_URL`.
- **Conformidade**: é possível registrar logs de auditoria, aplicar LGPD, bloquear temas sensíveis (salários de terceiros, dados de outras contas) e versionar as respostas aprovadas.

### Como plugar a API própria

1. Implemente um endpoint `POST` que receba `{ "question": "<pergunta predefinida>" }` e responda `{ "text": "...", "table": [{ "Coluna": "valor" }] }` (o campo `table` é opcional).
2. No servidor, o pipeline sugerido é: **guardrails** (allowlist de perguntas, filtro de PII) → **recuperação** (busca no knowledge base) → **geração restrita** (modelo com saída limitada aos trechos recuperados) → **pós-validação** (resposta contém apenas dados citados).
3. Configure `VITE_BANK_ASSISTANT_URL=https://sua-api.exemplo.com/assistente` no build do frontend. Sem a variável, a opção permanece desabilitada e o restante do app funciona normalmente.

> Esta interface é propositalmente compatível com esse contrato: qualquer backend que implemente o mesmo JSON pode ser usado, seja um RAG próprio, um serviço gerenciado ou um mock em desenvolvimento.

## 🧩 Entrega passo a passo: o que foi pedido e por quê

Esta seção resume a evolução do projeto em etapas, ligando cada pedido ao que existe hoje no código.

### 1. Base do desafio DIO

**Pedido:** interface bancária responsiva com chat em português, contas/saldos/extrato, começando com dados fictícios e evoluindo para consultas de leitura via API em backend protegido — sem usar Lovable.

**Entregue:** SPA React 19 + TypeScript + Vite no GitHub Pages; histórico fictício determinístico (`scripts/generate-financial-demo.mjs` → `financial-demo.json`, 6 contas e 504 transações em 24 meses); Edge Function Supabase `plaid-sandbox-data` que guarda credenciais Plaid e tokens fora do navegador; sessão anônima por navegador.

### 2. Fechar as lacunas apontadas pelo próprio README

**Pedido implícito:** a tabela de escopo marcava dois itens *Parciais* — explicar três padrões de gasto com evidência e extrato por período/conta no chat Plaid.

**Entregue:** `answerSpendingPatterns()` (top 3 categorias de consumo por moeda, com total, % de participação, nº de registros e estabelecimentos de exemplo) e intent de extrato com reconhecimento de conta por nome/tipo/máscara, listando até 50 transações. Bug corrigido: perguntas com "conta" faziam o backend pular o fetch de transações.

### 3. Profissionalizar a página do repositório

**Pedido:** descrição real do projeto no GitHub, badges, licença.

**Entregue:** descrição e 9 tópicos via `gh`, badges shields.io, seção de recursos, `LICENSE` MIT e depois um cabeçalho completo: logo SVG centralizado, botões de ação, badges de stack e índice (sumário) com âncoras.

### 4. Dashboard mais completo e profissional

**Pedido:** mais abas, temas diferentes, visual de banco digital (referência Itaú/Santander/Nubank), gráficos maiores e dinâmicos — sem sair do projeto.

**Entregue:**
- `FinanceOverview` em 4 abas: **Resumo** (KPIs + saldos por moeda), **Contas** (depósitos e dívidas), **Extrato** (filtros por mês, categoria, conta, moeda e status) e **Análise** (top categorias com barras de participação).
- Seletor de **período predefinido** no resumo: mês atual, últimos 3/12 meses, ano atual e todo o período — o filtro `period` em `FinanceFilters` vale para dashboard, gráfico e respostas do assistente local.
- **3 temas** (claro, oceano, noturno) via variáveis CSS, persistidos em `localStorage`.
- Topbar mais baixa com saudação por horário, data e resumo de contas.
- `MonthlyFlowPanel`: gráfico de fluxo de caixa **full-width** abaixo do workspace, com toggle **linhas/barras**, abas de ano, seletor de moeda, KPIs do ano e clique no mês abrindo o extrato filtrado.

### 5. Assistente sem IA generativa + caminho para RAG

**Pedido:** remover a "simulação de IA", usar perguntas predefinidas, e deixar lugar para um RAG via API própria do banco (sem funcionar neste projeto), documentando o porquê.

**Entregue:**
- Removido o campo de texto livre; perguntas viraram **chips agrupados por tema** (*Contas e saldos*, *Despesas e receitas*, *Extrato e análises*).
- Respostas determinísticas (`answerQuestion`) ou vindas de API — auditáveis e sem alucinação.
- Fonte **API do banco (RAG)**: `askBankAssistant()` faz `POST { question }` para `VITE_BANK_ASSISTANT_URL` e espera `{ text, table? }`; fica desabilitada até a URL existir. A seção "Por que uma API própria" documenta guardrails, menos tokens, contexto do banco e conformidade.
- Evolução de UX: metadados **fonte + horário** em cada resposta, botão **Copiar**, **Tentar novamente** em erros, skeleton de carregamento e label do período do painel junto às perguntas.

### 6. Painel de análises interativo

**Pedido:** transformar as perguntas do assistente em dashboards visuais prontos (só visualização), com gráficos coloridos, interativos e tooltips com período/valores.

**Entregue:** `AnalyticsDashboard` — seção própria antes da consulta à API Plaid, com seletor de moeda (BRL/USD/EUR) e cards:
- **Gastos por categoria** e **Fontes de entrada** (barras horizontais coloridas com tooltip de total, % e registros);
- **Maiores estabelecimentos**;
- **Gastos por ano** em largura total — clicável, expande os **12 meses** do ano com barras por mês;
- **Gastos por moeda** em donut interativo com bandeira, valor, quantidade de lançamentos e %;
- **Saldos por conta** (verde = dinheiro, vermelho = dívida, com disponível/limite no tooltip);
- **Evolução mensal** em gráfico de linhas de 24 meses com tooltip seguindo o cursor.

### 7. Identidade visual

**Pedido:** criar um logo para o MatriX Bank.

**Entregue:** `MatrixLogo.tsx` — SVG com gradiente verde e linha de crescimento em forma de "M"; usado na sidebar e como favicon (`public/logo.svg`, caminho relativo para funcionar no GitHub Pages).

### 8. Resiliência e qualidade (revisão externa)

**Pedido:** incorporar sugestões de outra avaliação do projeto.

**Entregue:**
- App sempre abre em **Histórico fictício** (Plaid é opt-in por pergunta), evitando lentidão/erro com Supabase pausado.
- Edge Function com **timeout de 20s por chamada Plaid** (`AbortController`) e **deadline total de 45s** nos retries de `PRODUCT_NOT_READY`; erros JSON padronizados e legíveis.
- `client.ts` diferencia **não configurado**, **offline/timeout** e **erro de API**; `askBankAssistant` tem timeout de 15s.
- Persistência de chat saneada (`lib/chat/storage.ts`): descarta itens corrompidos, limita mensagens, trata `QuotaExceededError`; botão **Limpar** com confirmação.
- `askPlaidSandbox(question, context?)` aceita campos estruturados opcionais (`intent`, `category`, `period`), retrocompatível com texto.
- Testes novos: sanitizer do storage, filtros combinados/período+categoria+conta, resultado vazio explícito e isolamento de moedas; smoke test cobre modo demo inicial, painéis, copiar, limpar histórico e mobile.
- CI passa a rodar `tsc` antes dos testes; Playwright permanece local (justificativa no README).

## 🧪 Histórico local de demonstração

O arquivo `src/data/financial-demo.json` contém dados inventados para uma pessoa fictícia. Não foram copiados de extratos, clientes ou instituições.

| Indicador | Conteúdo |
|---|---|
| Período | 01/01/2025 a 31/12/2026 |
| Contas | 6 contas em BRL, USD e EUR |
| Movimentações | 504 registros, 21 por mês |
| Pendências | 3, exibidas separadamente dos totais confirmados |
| Geração | Determinística pelo script `scripts/generate-financial-demo.mjs` |

Transferências próprias e pagamentos de dívidas são identificados para não serem confundidos com consumo. Saldos de abertura e fechamento fazem parte do fixture; registros pendentes não alteram saldos. As moedas são sempre totalizadas separadamente.

Para recriar o fixture:

```bash
npm run generate:data
npm test
```

## 🏗️ Arquitetura e segurança

```text
Navegador (React / GitHub Pages)
  ├─ Histórico local fictício → cálculos determinísticos no cliente
  └─ Pergunta Plaid → sessão Supabase → Edge Function
       ├─ valida usuário e origem permitida
       ├─ reutiliza o Item Sandbox associado ao auth.uid()
       ├─ consulta Plaid Sandbox no período solicitado
       └─ agrega resultados e devolve somente a resposta ao chat
```

- O frontend usa apenas `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. A chave pública não substitui autenticação nem autorização.
- `PLAID_CLIENT_ID`, `PLAID_SECRET` e a chave administrativa do Supabase permanecem nos segredos da Edge Function. Access tokens Plaid são armazenados no backend em `public.plaid_items`, com RLS habilitado e sem permissões para `anon`/`authenticated`.
- A função associa um Item a cada usuário autenticado. O frontend inicia uma sessão anônima Supabase para a demonstração; isso identifica uma sessão de navegador, **não uma identidade bancária ou de cliente real**.
- Ao criar o Item Sandbox, o backend solicita até 730 dias de histórico. A Plaid Sandbox gera dados sintéticos e não garante que cada fixture tenha transações em todo o intervalo. Os itens Sandbox expiram; o backend renova o Item antes do limite de 30 dias.
- As buscas paginadas usam `/transactions/get` com o intervalo solicitado e têm um teto de 5.000 registros por chamada. Para gastos, valores positivos são tratados como saídas e valores negativos como créditos/devoluções; pendências são excluídas do gasto confirmado.
- O `item_id`/access token não é enviado na resposta do chat. O endpoint não grava o extrato retornado no frontend nem compartilha consultas entre usuários.

### Limites da demonstração

Este repositório demonstra um fluxo funcional de sandbox, não uma arquitetura pronta para um milhão de clientes. A autenticação anônima, os dados sintéticos e as chamadas síncronas são adequados para avaliação educacional, mas não fornecem identidade de cliente, isolamento de produção completo, SLAs ou capacidade comprovada nessa escala. Um serviço real exigiria, entre outros pontos, autenticação forte, Plaid Link, sincronização incremental com `/transactions/sync`, persistência e indexação por usuário, criptografia/gestão de segredos, quotas e limites, observabilidade, tratamento de consentimento, políticas de retenção e testes de carga.

## ⚙️ Executar e validar localmente

Requisitos: Node.js 22+ e npm.

```bash
npm ci
npm run dev
```

Verificações:

```bash
npm test
npm run test:ui
npm run build
```

O build de produção usa Vite; o teste de interface executa um smoke test Playwright em desktop e celular. O workflow do GitHub Actions executa `tsc`, testes unitários e build antes do deploy; o smoke test Playwright permanece local (`npm run test:ui`) porque o download dos browsers no runner tornaria o CI lento e instável — os mesmos cenários são cobertos localmente antes de cada push.

## 🔌 Configurar Supabase e Plaid Sandbox

1. Crie um projeto Supabase e habilite **Anonymous Sign-Ins** em Authentication → Sign In / Providers.
2. Configure `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas **Variables** do GitHub Actions e, para desenvolvimento local, em `.env.local` (não versionado). A workflow `.github/workflows/pages.yml` lê essas variáveis na compilação.
3. Configure `PLAID_CLIENT_ID` e `PLAID_SECRET` com credenciais **Sandbox** nos segredos da Edge Function. Não use credenciais de produção e não as coloque no navegador, no chat ou no repositório.
4. Configure `ALLOWED_ORIGINS` com as origens em que o frontend será executado, por exemplo `https://marceloasl99.github.io,http://localhost:5173,http://127.0.0.1:5173`.
5. Faça login e associe a CLI Supabase ao seu projeto. A migration cria a tabela protegida dos Items:

```bash
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
npx supabase functions deploy plaid-sandbox-data
```

Se a função não tiver automaticamente disponível uma chave administrativa em `SUPABASE_SERVICE_ROLE_KEY` ou `SUPABASE_SECRET_KEYS`, configure a chave apropriada como segredo server-side da função. Nunca use essa chave como variável `VITE_*`.

6. Defina `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nas variáveis do repositório e execute a workflow **Publish GitHub Pages** (ou faça push para `main`). Sem essas variáveis, o histórico local continua funcionando; o modo Plaid não pode consultar a API.

> Se credenciais Plaid tiverem sido compartilhadas durante a preparação do projeto, revogue-as e emita novas antes de publicar.

## 📁 Organização do código

```text
src/
  App.tsx                         Composição, modo de dados e histórico de chat
  components/AnalyticsDashboard.tsx Painel de análises com gráficos interativos e tooltips
  components/AssistantPanel.tsx   Assistente por perguntas predefinidas e seletor de fonte
  components/FinanceOverview.tsx  Dashboard em abas: resumo, contas, extrato e análise
  components/MonthlyFlowPanel.tsx  Fluxo de caixa mensal em gráfico de linhas ou barras
  components/MatrixLogo.tsx        Logo SVG da marca (também favicon em public/logo.svg)
  components/PlaidSandboxPanel.tsx Consulta manual do Sandbox
  data/financial-demo.json        Histórico sintético local
  lib/chat/storage.ts             Persistência defensiva do histórico de conversas
  lib/finance/                    Cálculos, formatação, tipos e testes
  lib/plaid/                      Tipos de resposta da API
  lib/supabase/client.ts          Sessão e invocação da Edge Function
scripts/generate-financial-demo.mjs
supabase/
  functions/plaid-sandbox-data/   Autenticação, consulta e agregação server-side
  migrations/                     Tabela de Items Sandbox com RLS
```

## 🔎 MCPs e webhooks

- **Pluggy Docs MCP** (`https://mcp.pluggy.ai/mcp`): ferramenta de consulta à documentação; não é uma dependência executada pelo site.
- **Plaid MCP:** ferramenta para interações de desenvolvimento com a Sandbox; o fluxo implantado no site usa a API Plaid diretamente da Edge Function, sem MCP no browser.
- **Webhooks:** não fazem parte deste fluxo sob demanda. A aplicação consulta a API quando o usuário envia uma pergunta; não há sincronização automática em segundo plano.

## 📄 Tecnologias

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%2B%20Edge%20Functions-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Plaid](https://img.shields.io/badge/Plaid-Sandbox-111111?logo=plaid&logoColor=white)](https://plaid.com/)
[![GitHub Actions](https://img.shields.io/badge/GitHub%20Actions-CI%20%2F%20Pages-2088FF?logo=githubactions&logoColor=white)](https://github.com/features/actions)
[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Hosting-22272e?logo=github&logoColor=white)](https://pages.github.com/)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-2EAD33?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-Unit%20Tests-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)

## 📜 Licença

Este projeto é distribuído sob a licença **MIT** — veja o arquivo [LICENSE](LICENSE) para detalhes.
