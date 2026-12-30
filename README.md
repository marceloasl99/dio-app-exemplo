# MatriX Bank — desafio DIO de Open Finance com MCP

Aplicação educacional de banco fictício com chat financeiro em português. O cliente conversa com a **MatriX IA** para explorar contas, saldos e movimentações usando regras determinísticas sobre um arquivo local de dados sintéticos.

> **Demonstração · Dados fictícios.** Nenhum banco ou API financeira está conectado. Os dados não pertencem a clientes reais e não são respostas da Plaid ou da Pluggy.

## Demo online

**https://marceloasl99.github.io/dio-app-exemplo/**

Publicado via GitHub Pages (branch `gh-pages`, build estático do Vite).

## Entrega e escopo

- **Interface:** React, TypeScript e Vite; chat e resumo financeiro em uma aplicação responsiva.
- **Período demonstrado:** 1º de janeiro a 31 de dezembro de 2026.
- **Fonte de dados:** `src/data/financial-demo.json`, gerado localmente; seis contas e 252 transações, 21 por mês, com exatamente três pendentes.
- **Assistente:** respostas calculadas em código, sem um modelo de IA ou chamada de API em tempo de execução. Entende consultas de contas/saldos, últimas transações, categorias, alimentação, entradas/saídas, pendências e visão mensal.
- **Uso somente leitura:** não há pagamentos, transferências, contratação de crédito ou outras operações de escrita.
- **Hospedagem:** ainda não implantada. O projeto pode ser executado localmente; esta documentação não anuncia uma URL de app publicada.

### Plano registrado antes da implementação

O escopo e os critérios foram registrados primeiro neste README. A implementação foi organizada em sete etapas:

1. Definir regras e limites da demonstração e registrar os critérios de aceite.
2. Gerar dados coerentes e sem informações pessoais, com seis contas e 252 movimentações distribuídas por 12 meses.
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
- Mostrar visão dos últimos 12 meses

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

O extrato pode ser combinado por mês, categoria, moeda, conta, situação e texto da descrição/categoria. Pendências ficam realçadas e identificadas separadamente. O gráfico anual e os totais respeitam a moeda selecionada. Campos ausentes são exibidos como **“Não informado”**.

## Dados e regras financeiras

O gerador `scripts/generate-financial-demo.mjs` cria `src/data/financial-demo.json`. O arquivo cobre janeiro a dezembro de 2026, contém 252 registros (21 por mês) e três transações pendentes. Inclui entradas, compras, despesas recorrentes, operações em BRL/USD/EUR, transferências entre contas próprias e pagamentos de dívidas. Todos os valores estão em centavos inteiros e todos os registros são fictícios.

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
```

A camada de dados pode ser substituída futuramente por uma API de backend seguro. Nesta entrega, `PLAID_*` e `PLUGGY_*` em `.env.example` são apenas nomes de referência para uma integração futura: a interface não carrega essas variáveis e não faz chamadas bancárias.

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

**Importante:** Client ID, secret e access token da Plaid são segredos de desenvolvimento. Não os inclua em prompts públicos, arquivos versionados, frontend, screenshots ou histórico do Git. O `.env.example` contém nomes vazios; o app não consome essas variáveis.

## Segurança e publicação no GitHub

- `.gitignore` exclui `.env`, arquivos `.env.*` (mantendo apenas `.env.example`), `pluggy.txt`, PDFs, `node_modules/`, `dist/` e saídas de testes.
- `.env.example` contém apenas nomes de configuração sem valores.
- Não há credenciais ou identidade pessoal no dataset fictício.
- Não há conexão ativa com Plaid ou Pluggy, nem alegação de conexão ativa na interface.
- Repositório: [marceloasl99/dio-app-exemplo](https://github.com/marceloasl99/dio-app-exemplo).
- **App publicado:** não configurado. O repositório GitHub não é, por si só, uma hospedagem da aplicação.

## Auto-revisão dos critérios de aceite

| Critério | Resultado |
|---|---|
| Chat é o foco e está em português brasileiro | Implementado |
| Selo “Demonstração · Dados fictícios” visível | Implementado |
| Enter envia; Shift+Enter quebra linha; vazio bloqueado | Implementado |
| Interface desktop e celular | Implementada; smoke test inclui ambos |
| 6 contas e 252 registros nos 12 meses de 2026 | Gerado e verificado |
| Exatamente 3 pendências fora dos totais confirmados | Implementado e testado |
| Moedas separadas e convenção Plaid respeitada | Implementado e testado |
| Transferências, dívidas e limites separados do consumo/saldo | Implementado |
| Nova conversa e histórico local | Implementados e cobertos pelo smoke test |
| MCPs Pluggy e Plaid documentados sem segredos no app | Documentado; não usado em runtime |
| Pagamentos, transferências e outras operações de escrita | Não incluídos |

### Conferência antes de publicar

- [x] Repositório `marceloasl99/dio-app-exemplo` público e em minúsculas, sem acentos.
- [ ] `pluggy.txt`, `.env`, PDFs e qualquer credencial local continuam ignorados e fora do commit.
- [ ] `npm test`, `npm run test:ui`, `npm run build` e `npm audit` sem falhas.
- [ ] Revisar os arquivos staged antes do commit; não publicar logs ou dados de conta reais.
- [ ] Só preencher uma URL de aplicação após implantá-la de fato.
