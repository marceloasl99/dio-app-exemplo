# MatriX Bank — desafio DIO de Open Finance com MCP

Aplicação educacional de banco fictício com chat financeiro em português. O cliente conversa com a **MatriX IA** para explorar contas, saldos e movimentações usando regras determinísticas sobre um arquivo local de dados sintéticos.

> **Demonstração · Dados fictícios.** O histórico principal é sintético e local. O painel Plaid Sandbox separado consulta dados de teste gerados pela Plaid; nenhuma conta bancária real é conectada.

## Demo online

**https://marceloasl99.github.io/dio-app-exemplo/**

Publicado via GitHub Pages (branch `gh-pages`, build estático do Vite). A interface usa o histórico local fictício; o painel Plaid Sandbox consulta, sob demanda, dados de teste via Supabase.

## Entrega e escopo

- **Interface:** React, TypeScript e Vite; chat e resumo financeiro em uma aplicação responsiva.
- **Período demonstrado:** 1º de janeiro de 2025 a 31 de dezembro de 2026 (24 meses completos).
- **Demonstração local:** `src/data/financial-demo.json`, com seis contas e 504 transações (21 por mês), incluindo exatamente três pendentes.
- **Plaid Sandbox:** consulta sob demanda por função server-side do Supabase; cada consulta cria um Item de teste e mantém o access token somente no backend durante a requisição.
- **Assistente:** respostas do extrato local calculadas em código, sem um modelo de IA remoto. Entende consultas de contas/saldos, últimas transações, categorias, alimentação, entradas/saídas, pendências e visão mensal.
- **Uso somente leitura:** não há pagamentos, transferências, contratação de crédito ou outras operações de escrita.
- **Webhooks:** não implementados nesta versão; o roteiro da atividade pede explicitamente consultas iniciadas pelo usuário, sem webhook.

### Plano registrado antes da implementação

O escopo e os critérios foram registrados primeiro neste README. A implementação foi organizada em sete etapas:

1. Definir regras e limites da demonstração e registrar os critérios de aceite.
2. Gerar dados coerentes e sem informações pessoais, com seis contas e 504 movimentações distribuídas por 24 meses.
3. Separar tipos, formatação e cálculos financeiros da interface.
4. Construir chat, histórico, filtros, visão de contas, extrato e gráficos para desktop e celular.
5. Testar convenções financeiras, filtros, perguntas, histórico e layouts.
6. Executar testes, build e auditoria de dependências; verificar arquivos locais e credenciais antes de publicar.
7. Publicar o código no repositório GitHub `marceloasl99/dio-app-exemplo`; não declarar uma hospedagem que não foi feita.

## Executar localmente

Requisitos: Node.js compatível com Vite e npm.

```bash
npm install
npm run dev
```

O Vite informa o endereço local no terminal. Para verificar a entrega:

```bash
npm test
npm run test:ui
npm run build
```

`npm test` executa os testes unitários de regras financeiras. `npm run test:ui` inicia um Vite temporário e executa verificações Playwright em desktop e celular. `npm run build` executa o type-check do TypeScript e gera a versão de produção em `dist/`.

Para regenerar deterministicamente o conjunto local:

```bash
npm run generate:data
```

## O que o app oferece

### Chat com MatriX IA

A tela começa com a saudação “Olá! Sou a MatriX IA. O que você quer entender sobre suas finanças?” e sugestões clicáveis:

- Mostrar minhas contas
- Consultar meus saldos
- Ver minhas 5 últimas transações
- Quanto gastei com alimentação?
- Resumir minhas movimentações por categoria
- Mostrar visão dos últimos 24 meses

Digite uma pergunta no campo fixo ao fim do chat. **Enter** envia, **Shift+Enter** insere uma quebra de linha e texto vazio não é enviado. Os estados de análise e ausência de resultados são apresentados na interface. As respostas combinam texto com tabelas quando há registros para exibir.

Conversas são mantidas no `localStorage` deste navegador; é possível iniciar uma conversa, retornar ao histórico e continuar uma conversa salva. O conteúdo do histórico não é enviado a um serviço remoto.

### Contas, saldos e extrato

Há seis contas fictícias:

| Conta | Moeda | Dados apresentados |
|---|---|---|
| Conta Corrente | BRL | Saldo atual e disponível |
| Reserva / Poupança | BRL | Saldo atual e disponível |
| Conta em dólar | USD | Saldo atual e disponível |
| Conta em euro | EUR | Saldo atual; saldo disponível ausente |
| Cartão de crédito | BRL | Dívida, limite total e limite disponível |
| Empréstimo pessoal | BRL | Saldo devedor; limite e disponibilidade ausentes |

O extrato pode ser combinado por mês (com ano), categoria, moeda, conta, situação e texto da descrição/categoria. Pendências ficam realçadas e identificadas separadamente. O gráfico mensal é agrupado por ano, e os totais respeitam a moeda selecionada. Campos ausentes são exibidos como **“Não informado”**.

## Histórico fictício de dois anos

O conjunto de exemplo representa a atividade financeira de **uma pessoa fictícia**, com seis contas em três moedas, durante 24 meses completos: **01/01/2025 a 31/12/2026**. Não foi copiado de extrato, cliente ou instituição real. Nomes de estabelecimentos, descrições, saldos, datas e valores são inventados para demonstração; não servem como projeção, recomendação ou retrato de uma pessoa real.

| Indicador | Definição |
|---|---|
| Arquivo-fonte | `src/data/financial-demo.json` |
| Período | Janeiro/2025 a dezembro/2026, inclusive |
| Contas | 6 contas de demonstração |
| Movimentações | 504 registros, com 21 em cada mês |
| Pendências | 3 registros, apresentados à parte dos totais confirmados |
| Moedas | BRL, USD e EUR, sempre totalizadas separadamente |
| Data-base dos saldos de abertura | 31/12/2024 |
| Data-base dos saldos de fechamento | 31/12/2026 |
| Geração | Determinística; a mesma versão do gerador produz os mesmos dados |

### Contas simuladas

| Conta | Moeda | Classificação | Conteúdo demonstrado |
|---|---|---|---|
| Conta Corrente | BRL | Ativo | Salário, despesas recorrentes e do cotidiano, transferências e pagamentos |
| Reserva / Poupança | BRL | Ativo | Saldo inicial, transferências próprias e rendimento |
| Conta em dólar | USD | Ativo | Saldo e despesas digitais em moeda estrangeira |
| Conta em euro | EUR | Ativo | Compras e transporte; saldo disponível intencionalmente ausente (`null`) |
| Cartão de crédito | BRL | Passivo | Compras, pagamentos, dívida e limites total/disponível |
| Empréstimo pessoal | BRL | Passivo | Saldo devedor e amortizações; disponibilidade/limite não informados |

Os saldos de abertura são valores inventados usados como posição em 31/12/2024, imediatamente antes do período histórico. Cada conta guarda no JSON o saldo inicial e o saldo final. Este último é derivado das movimentações confirmadas até 31/12/2026, com a regra contábil correspondente a ativo ou passivo; registros pendentes não alteram o saldo. As transferências próprias e os pagamentos de dívida aparecem em pares identificáveis para que não sejam confundidos com consumo.

### Como o arquivo foi gerado

O script `scripts/generate-financial-demo.mjs` monta o conjunto com modelos determinísticos de movimentação recorrente, valores em centavos inteiros e variações mensais definidas no próprio código; não usa aleatoriedade, arquivos pessoais, credenciais ou chamadas a APIs. Em cada mês, são gerados 18 registros-base, dois gastos recorrentes em moeda estrangeira e um registro variável, totalizando 21. As datas e IDs incluem ano e mês para manter os dois anos distintos. Três compras de mercado (`Mercado do Bairro`, dia 10) são marcadas como pendentes: março/2025, setembro/2025 e outubro/2026.

Para recriar o JSON a partir do script:

```bash
npm run generate:data
npm test
```

Os testes confirmam as seis contas, os 24 meses contínuos, os 21 registros mensais, as 504 movimentações, as três pendências, as três moedas e as regras de agregação. A interface também permite filtrar cada mês por ano, comparar meses de anos diferentes e pedir a visão dos últimos 12 ou 24 meses.

## Regras financeiras

Regras aplicadas nos cálculos em `src/lib/finance/calculations.ts`:

1. **Sinal Plaid:** valor positivo representa saída; valor negativo representa entrada.
2. **Moedas:** BRL, USD e EUR são formatados e totalizados separadamente. Não há conversão cambial.
3. **Pendências:** os três registros pendentes não entram em totais confirmados; aparecem em contagem/valores separados.
4. **Transferências próprias:** são classificadas à parte e não compõem o consumo por categoria.
5. **Dívidas:** saldos de cartão e empréstimo não são dinheiro disponível. Limite total e limite disponível também são campos distintos.
6. **Transparência:** respostas numéricas informam o período e a quantidade de registros (ou contas, conforme o resumo solicitado) considerada.
7. **Sem dados inventados:** consultas sem suporte no conjunto local recebem uma explicação sobre o escopo e exemplos de perguntas atendidas.

## Arquitetura

```text
src/
  App.tsx                         Composição, navegação e histórico local
  components/
    AssistantPanel.tsx            Chat, sugestões, respostas e composer
    FinanceOverview.tsx           Contas, filtros, agregações e extrato
  data/
    financial-demo.json           Fonte local sintética
  lib/finance/
    calculations.ts               Filtros, totais, agregações e respostas
    formatting.ts                 Formatação de moeda e data
    types.ts                      Tipos para dados e interface
    calculations.test.ts          Testes unitários financeiros
scripts/
  generate-financial-demo.mjs     Geração determinística dos dados
tests/
  ui-smoke.cjs                    Smoke test Playwright desktop/celular
supabase/
  config.toml                     JWT obrigatório na Edge Function
  functions/plaid-sandbox-data/   Proxy seguro para a API Plaid Sandbox
```

A demonstração local continua disponível como fallback. A consulta Plaid é independente e requer a configuração do Supabase abaixo. O app não envia chaves Plaid nem chama a API bancária diretamente do navegador.

## Plaid Sandbox via Supabase

O app cria um Item de teste diretamente na API Plaid Sandbox, usando as credenciais guardadas no Supabase, e consulta somente leitura. A Edge Function chama `/sandbox/public_token/create` e `/item/public_token/exchange` em cada consulta; usa o access token resultante para buscar contas em `/accounts/get` e transações dos últimos 90 dias em `/transactions/get`, percorrendo todas as páginas (`options.count`, `options.offset`, `total_transactions`). O token não é retornado nem enviado ao navegador. Cada clique cria um Item novo no Sandbox; esses dados são independentes do histórico local fictício. O MCP Plaid continua disponível para uso de desenvolvimento, mas não participa do fluxo hospedado do app.

### 1. Criar e configurar o projeto Supabase

1. Crie um projeto Supabase e habilite **Anonymous Sign-Ins** em Authentication → Sign In / Providers. Isso permite que o professor teste sem receber uma credencial de conta; cada navegador obtém uma sessão anônima.
2. No repositório GitHub, cadastre `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em **Settings → Secrets and variables → Actions → Variables**. São configuração pública do cliente Supabase; a autorização dos dados depende da autenticação e da função, não de esconder a anon key.
3. Para desenvolvimento local, copie os mesmos dois valores para `.env.local` (arquivo ignorado pelo Git). A URL do projeto é `https://hmohswuhertuwwtstvdk.supabase.co`; copie a **publishable/anon key** em Project Settings → API Keys. Nunca use a secret/service-role key no frontend.
4. No Supabase, adicione em **Edge Functions → Secrets**: `PLAID_CLIENT_ID`, `PLAID_SECRET` e `ALLOWED_ORIGINS`. Use somente credenciais Sandbox. `ALLOWED_ORIGINS` deve conter `https://marceloasl99.github.io,http://localhost:5173,http://127.0.0.1:5173`. Não é necessário configurar `PLAID_ACCESS_TOKEN`: a função cria e troca um token temporário em cada consulta.
5. Se as credenciais Plaid anteriores foram compartilhadas durante a preparação, revogue/rotacione o Sandbox secret antes de publicar. Não cole credenciais no código, no `.env` do frontend ou no chat.
6. Instale e autentique a CLI do Supabase com um **Personal Access Token** (a senha do painel ou do banco não é usada), associe a pasta ao projeto e publique:

```bash
npx supabase login
npx supabase link --project-ref hmohswuhertuwwtstvdk
npx supabase functions deploy plaid-sandbox-data
```

`supabase/config.toml` exige JWT. O frontend inicia uma sessão anônima e a função valida essa sessão antes de usar os segredos Plaid. Para publicar a interface com as variáveis novas, execute **Actions → Publish GitHub Pages → Run workflow**; um push para `main` também publica automaticamente. O workflow instala as dependências, roda `npm test` e compila o app com `VITE_SUPABASE_*`.

Se as variáveis públicas ainda não estiverem configuradas, o app continua utilizável com dados fictícios e informa que a integração não está configurada. Erros de autenticação ou de API são mostrados sem exibir chaves ou tokens.

## Escopo Pluggy e webhooks no exercício

- **Pluggy Docs MCP:** `https://mcp.pluggy.ai/mcp` é usado pelo assistente de desenvolvimento para consultar documentação. O exercício não pede que o site consulte contas Pluggy; Client ID/Secret Pluggy não são necessários para essa entrega.
- **Plaid Sandbox MCP:** é documentado para uso em clientes MCP locais. O fluxo hospedado escolhido para este projeto cria o Item de teste diretamente pela API Plaid Sandbox no backend Supabase; o navegador nunca executa MCP nem recebe o access token. Se a avaliação exigir que a criação do Item seja feita especificamente via MCP, essa etapa deve ser demonstrada separadamente no cliente MCP local.
- **Webhooks:** o roteiro da atividade diz para não implementar webhook nesta primeira versão; as consultas começam quando o usuário solicita. Um webhook futuro precisaria de URL HTTPS pública, validação da origem/autenticidade e tratamento idempotente no backend; o evento apenas avisa que a API deve ser consultada novamente.

## MCP da Pluggy e Plaid Sandbox

Os MCPs são ferramentas para o ambiente de desenvolvimento/assistente, não uma conexão entre o navegador e os bancos. A demonstração atual continua local mesmo se um MCP estiver configurado.

### Pluggy Docs MCP

- **Endpoint:** `https://mcp.pluggy.ai/mcp`
- **Transporte:** Streamable HTTP
- **Credenciais:** não são necessárias para consultar a documentação
- **Finalidade:** localizar documentação de integração Pluggy durante o desenvolvimento. Este MCP de documentação não fornece as contas ou transações usadas pelo app.

Adicione o servidor HTTP à configuração MCP do seu cliente, conforme o formato aceito por ele. Exemplo para clientes que usam JSON com `type`:

```json
{
  "mcpServers": {
    "pluggy-docs": {
      "type": "http",
      "url": "https://mcp.pluggy.ai/mcp"
    }
  }
}
```

### Plaid Sandbox MCP (`mcp-server-plaid`)

O servidor oficial do toolkit Plaid usa STDIO e pode ser iniciado via `uvx`. Configure-o **somente no cliente MCP local**, com chaves Sandbox próprias. Exemplo no formato `mcpServers`:

```json
{
  "mcpServers": {
    "plaid": {
      "command": "uvx",
      "args": ["mcp-server-plaid"],
      "env": {
        "PLAID_CLIENT_ID": "${input:plaid_client_id}",
        "PLAID_SECRET": "${input:plaid_secret}"
      }
    }
  }
}
```

O cliente deve oferecer mecanismo de entrada segura para substituir `${input:...}`; adapte a sintaxe ao seu cliente MCP. Não salve valores reais neste repositório nem em configurações compartilhadas. O servidor pode pesquisar documentação, preparar dados fictícios e obter tokens do Sandbox, conforme as ferramentas disponíveis no toolkit. Consulte as instruções oficiais e atualizadas em [plaid/ai-coding-toolkit — sandbox](https://github.com/plaid/ai-coding-toolkit/tree/main/sandbox).

**Importante:** Client ID e secret da Plaid são segredos de desenvolvimento. Não os inclua em prompts públicos, arquivos versionados, frontend, screenshots ou histórico do Git. O app não envia esses valores ao navegador.

## Segurança e publicação no GitHub

- `.gitignore` exclui `.env`, arquivos `.env.*` (mantendo apenas `.env.example`), `pluggy.txt`, PDFs, `node_modules/`, `dist/` e saídas de testes.
- `.env.example` contém apenas nomes de configuração sem valores.
- Não há credenciais ou identidade pessoal no dataset fictício.
- Pluggy API não é chamada; Pluggy MCP é somente documentação.
- Plaid Sandbox é consultado somente quando solicitado; a interface não indica sucesso antes de uma resposta válida. Os dados retornados pela Sandbox são dados de teste, não dados bancários reais.
- Repositório: [marceloasl99/dio-app-exemplo](https://github.com/marceloasl99/dio-app-exemplo).
- **App publicado:** [GitHub Pages](https://marceloasl99.github.io/dio-app-exemplo/); o histórico local e o painel Plaid Sandbox estão disponíveis. A consulta Plaid depende dos segredos do backend Supabase e do serviço Sandbox.

## Auto-revisão dos critérios de aceite

| Critério | Resultado |
|---|---|
| Chat é o foco e está em português brasileiro | Implementado |
| Selo “Demonstração · Dados fictícios” visível | Implementado |
| Enter envia; Shift+Enter quebra linha; vazio bloqueado | Implementado |
| Interface desktop e celular | Implementada; smoke test inclui ambos |
| 6 contas e 504 registros nos 24 meses de 2025–2026 | Gerado e verificado |
| Exatamente 3 pendências fora dos totais confirmados | Implementado e testado |
| Moedas separadas e convenção Plaid respeitada | Implementado e testado |
| Transferências, dívidas e limites separados do consumo/saldo | Implementado |
| Nova conversa e histórico local | Implementados e cobertos pelo smoke test |
| Plaid `/accounts/get` e `/transactions/get` server-side | Implementados e publicados; consulta Sandbox testada |
| MCPs Pluggy e Plaid documentados sem segredos no app | Documentado; não usado em runtime |
| Pagamentos, transferências e outras operações de escrita | Não incluídos |

### Verificações da versão publicada

- [x] `npm test`: testes unitários de dataset, filtros, agregações e períodos aprovados.
- [x] `npm run test:ui`: smoke test desktop e mobile aprovado, incluindo filtros dos dois anos.
- [x] `npm run build`: verificação TypeScript e build de produção aprovados.
- [x] Dataset confirmado com 504 registros, 24 meses completos, seis contas e três pendências.
- [x] Histórico e documentação publicados no repositório `marceloasl99/dio-app-exemplo`.
- [x] Nenhum dado bancário real ou credencial é incluído no histórico fictício.
