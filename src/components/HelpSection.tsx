export default function HelpSection() {
  return (
    <section className="help-section" id="ajuda" aria-label="Central de ajuda e funcionamento do sistema">
      <div className="section-heading-row">
        <div>
          <p className="eyebrow">AJUDA &amp; GUIA DO SISTEMA</p>
          <h2>Como funciona o MatriX Bank</h2>
          <p>Entenda o fluxo das perguntas, as três fontes de dados, as regras financeiras adotadas e como exportar e analisar seu extrato.</p>
        </div>
      </div>

      <div className="help-steps">
        <article className="help-step-card">
          <span className="help-step-num">1</span>
          <h3>Pergunte ou filtre</h3>
          <p>Digite uma pergunta no campo de mensagem do assistente, clique em uma pergunta rápida ou use os filtros de período, conta, categoria e moeda.</p>
        </article>
        <article className="help-step-card">
          <span className="help-step-num">2</span>
          <h3>Escolha a fonte</h3>
          <p>Alterne entre <strong>Histórico fictício</strong> (local), <strong>Plaid Sandbox (API)</strong> (via Supabase Edge Function) ou <strong>API do banco (RAG · Simulação)</strong>.</p>
        </article>
        <article className="help-step-card">
          <span className="help-step-num">3</span>
          <h3>Cálculo auditável</h3>
          <p>Os totais são sempre calculados por código determinístico sobre os registros disponíveis, sem inventar números e com contagem de registros analisados.</p>
        </article>
        <article className="help-step-card">
          <span className="help-step-num">4</span>
          <h3>Gráficos e exportação</h3>
          <p>Passe o mouse nos gráficos para ver detalhes (MoM, YoY, ticket médio), clique para abrir o extrato filtrado e exporte em <strong>CSV</strong> ou <strong>JSON</strong>.</p>
        </article>
      </div>

      <div className="help-columns">
        <article className="help-card">
          <h3>As 3 fontes de dados do assistente</h3>
          <ul className="help-list">
            <li>
              <strong>Histórico fictício (padrão):</strong> usa <code>financial-demo.json</code> (6 contas e 504 transações entre 01/01/2025 e 31/12/2026). Responde no próprio navegador com zero dependência externa.
            </li>
            <li>
              <strong>Plaid Sandbox (API):</strong> consulta uma Supabase Edge Function autenticada por sessão anônima. Credenciais <code>PLAID_*</code> e <code>access_token</code> ficam exclusivamente no servidor.
            </li>
            <li>
              <strong>API do banco (RAG · Simulação):</strong> demonstra localmente o pipeline seguro de LLM + RAG (guardrails, busca vetorial top-3, contexto agregado sem PII, citações <code>[DOC-xxx]</code> e contrato JSON).
            </li>
          </ul>
        </article>

        <article className="help-card">
          <h3>Regras de leitura financeira (DIO)</h3>
          <ul className="help-list">
            <li><strong>Sinais das transações:</strong> na convenção Plaid, valores positivos representam saídas e negativos representam entradas. No extrato exibimos <code>−</code> e <code>+</code> para facilitar a leitura.</li>
            <li><strong>Dinheiro disponível × dívida × limite:</strong> saldos de cartão de crédito e empréstimo são passivos (dívidas). Limite disponível não é dinheiro depositado.</li>
            <li><strong>Moedas isoladas:</strong> <code>BRL</code>, <code>USD</code> e <code>EUR</code> nunca são somados nem convertidos entre si. No donut de moedas, as fatias usam quantidade de lançamentos.</li>
            <li><strong>Pendências e campos ausentes:</strong> transações pendentes ficam fora dos totais confirmados e campos nulos aparecem como <em>“Não informado”</em>.</li>
          </ul>
        </article>
      </div>

      <div className="help-faq">
        <h3>Perguntas frequentes</h3>
        <details>
          <summary>Como funciona o campo de mensagem do assistente?</summary>
          <p>Pressione <strong>Enter</strong> para enviar ou <strong>Shift + Enter</strong> para quebrar linha. Mensagens vazias são bloqueadas. Cada resposta mostra a fonte utilizada, o horário, botão de copiar e, quando aplicável, cartões de destaque e tabela resumida.</p>
        </details>
        <details>
          <summary>Como selecionar um período específico e exportar o extrato?</summary>
          <p>Abra a aba <strong>Extrato</strong> no dashboard. Use os atalhos de <strong>Período rápido</strong>, escolha um <strong>Mês</strong> ou defina as datas <strong>De</strong> e <strong>Até</strong>. Depois clique em <strong>Exportar CSV</strong> (separador <code>;</code> com proteção contra fórmulas e BOM UTF-8 para Excel) ou <strong>Exportar JSON</strong> (com resumo por moeda e aviso de dados fictícios).</p>
        </details>
        <details>
          <summary>Os gráficos interativos filtram o extrato automaticamente?</summary>
          <p>Sim. No <strong>Fluxo de Caixa</strong> (linhas ou barras), clicar em um mês abre o extrato filtrado naquele mês. No <strong>Painel de Análises</strong>, clicar em uma categoria, conta ou mês expandido do ano leva direto ao extrato com o filtro aplicado.</p>
        </details>
        <details>
          <summary>Por que não há Pix, transferências ou pagamentos reais?</summary>
          <p>Por escopo e segurança educacional da entrega DIO, a aplicação é exclusivamente de <strong>leitura</strong> e demonstração. Nenhuma conta bancária real é conectada e nenhum valor é movimentado.</p>
        </details>
        <details>
          <summary>O simulador RAG chama alguma IA externa ou envia meus dados?</summary>
          <p>Não. Sem a variável <code>VITE_BANK_ASSISTANT_URL</code>, o pipeline roda localmente de forma determinística usando uma base fictícia de 6 documentos institucionais. Ao configurar uma API própria real, o app muda automaticamente para o modo <code>API RAG LIVE</code>.</p>
        </details>
      </div>
    </section>
  );
}
