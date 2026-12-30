# MatriX Bank | Open Finance e assistente financeiro

Aplicação educacional criada para a entrega do projeto DIO. O MatriX Bank combina um histórico financeiro fictício de dois anos com um chat que pode responder usando esse conjunto local ou consultar, sob demanda, a **Plaid Sandbox** por meio de uma **Supabase Edge Function**.

> **Demonstração somente.** Não conecta contas bancárias reais, não movimenta dinheiro e não deve ser apresentada como um serviço financeiro de produção.

## 🚀 Demonstração

**Aplicação:** https://marceloasl99.github.io/dio-app-exemplo/ · **Repositório:** https://github.com/marceloasl99/dio-app-exemplo

O projeto é uma SPA React/TypeScript publicada no GitHub Pages. O painel financeiro usa dados sintéticos locais; no chat, escolha a fonte **Histórico fictício** ou **Plaid Sandbox (API)**. Quando o modo Plaid está configurado, cada pergunta é enviada ao backend para consultar apenas o período solicitado. A interface mostra **“AGUARDE — consultando...”** enquanto a chamada estiver em andamento.

## 🎯 Objetivo e escopo da entrega

O objetivo é demonstrar, em um protótipo verificável, uma experiência de Open Finance: visualizar contas e movimentações, fazer perguntas em português sobre os dados e manter as credenciais de integração fora do navegador.

O que foi implementado para atender a esse objetivo:

- Interface de banco responsiva, com chat, contas, saldos, filtros e extrato.
- Dados fictícios determinísticos cobrindo 24 meses completos, de janeiro/2025 a dezembro/2026.
- Respostas locais calculadas por regras explícitas, sem depender de um modelo remoto.
- Integração opcional com Plaid Sandbox por uma função server-side no Supabase.
- Consulta iniciada pela pergunta do usuário, com espera visível, intervalo de datas, paginação no backend e agregação por moeda.
- Publicação da interface estática no GitHub Pages e documentação do fluxo de configuração.

### Sobre a escolha de ferramentas

O protótipo foi desenvolvido diretamente neste repositório, sem usar o Lovable. O **GitHub** guarda o código e publica o frontend; o **Supabase** autentica a sessão de demonstração e executa chamadas server-side; a **Plaid Sandbox** fornece instituições, contas e transações sintéticas. O **Pluggy Docs MCP** e o **Plaid MCP** são ferramentas de apoio ao desenvolvimento/consulta de documentação — não são executados pelo site hospedado.

## 🧭 Como usar

No topo do chat, selecione a fonte:

| Fonte | De onde vêm os dados | Exemplos |
|---|---|---|
| Histórico fictício | JSON de demonstração empacotado com o frontend; respostas calculadas no navegador | “Compare março de 2025 com março de 2026”; “Mostre o histórico dos últimos 24 meses” |
| Plaid Sandbox (API) | Item de teste associado à sessão no backend Supabase; consultado ao enviar cada pergunta | “Quanto gastei com transporte nos últimos 12 meses?”; “Ver minhas cinco últimas transações”; “Consultar meus saldos” |

O modo Plaid dá suporte a consultas de contas/saldos, últimas transações, gastos com **transporte** ou **alimentação**, e resumo por categoria. “Últimos 12 meses”/“último ano” significa janela móvel de 365 dias; “ano passado” significa ano-calendário anterior; uma pergunta sem período usa os últimos 90 dias. O backend também aceita um ano explícito. A resposta inclui o intervalo consultado e não converte moedas.

O chat Plaid devolve totais e tabelas resumidas, não envia todo o extrato ao navegador. A seção separada **Consultar Plaid Sandbox** pode mostrar até 100 transações recentes para inspeção manual. Erros da API são apresentados como erro; a aplicação não troca silenciosamente para os dados locais.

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

O build de produção usa Vite; o teste de interface executa um smoke test Playwright em desktop e celular.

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
  components/AssistantPanel.tsx   Chat, seletor de fonte e estado de espera
  components/FinanceOverview.tsx  Resumo local, filtros, contas e extrato
  components/PlaidSandboxPanel.tsx Consulta manual do Sandbox
  data/financial-demo.json        Histórico sintético local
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

React · TypeScript · Vite · Supabase Auth/Edge Functions · Plaid Sandbox · GitHub Actions · GitHub Pages · Playwright · Vitest
