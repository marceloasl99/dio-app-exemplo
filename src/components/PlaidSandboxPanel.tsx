import { useState } from "react";
import { fetchPlaidSandboxData } from "../lib/supabase/client";
import type { PlaidSandboxResponse } from "../lib/plaid/types";

const backendConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL?.trim() &&
  import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
);

function formatAmount(amount: number | null, isoCurrencyCode: string | null, unofficialCurrencyCode: string | null): string {
  if (amount === null) return "Não informado";
  const currency = isoCurrencyCode ?? unofficialCurrencyCode;
  if (currency && /^[A-Z]{3}$/.test(currency)) {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(amount);
  }
  return `${amount.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}${currency ? ` ${currency}` : ""}`;
}

function renderAccounts(result: PlaidSandboxResponse) {
  return result.accounts.map((account) => (
    <article className="plaid-account" key={account.accountId}>
      <div>
        <strong>{account.name}</strong>
        <small>{account.officialName ?? "Nome oficial não informado"} · {account.type}{account.subtype ? ` / ${account.subtype}` : ""}{account.mask ? ` · final ${account.mask}` : ""}</small>
      </div>
      <dl>
        <div><dt>Saldo atual</dt><dd>{formatAmount(account.balances.current, account.balances.isoCurrencyCode, account.balances.unofficialCurrencyCode)}</dd></div>
        <div><dt>Disponível</dt><dd>{formatAmount(account.balances.available, account.balances.isoCurrencyCode, account.balances.unofficialCurrencyCode)}</dd></div>
      </dl>
    </article>
  ));
}

export default function PlaidSandboxPanel() {
  const [result, setResult] = useState<PlaidSandboxResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function queryPlaidSandbox() {
    setLoading(true);
    setError("");
    try {
      setResult(await fetchPlaidSandboxData());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível consultar o Plaid Sandbox.");
      setResult(null);
    } finally {
      setLoading(false);
    }
  }

  const transactions = result
    ? [...result.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 100)
    : [];
  const accountNames = new Map(result?.accounts.map((account) => [account.accountId, account.name]) ?? []);

  return (
    <section className="plaid-panel" aria-label="Consulta Plaid Sandbox">
      <div className="plaid-panel-heading">
        <div>
          <p className="eyebrow">API DE TESTE · SOMENTE LEITURA</p>
          <h2>Consultar Plaid Sandbox</h2>
          <p>Busca contas e transações dos últimos 90 dias. O access token permanece no backend Supabase.</p>
        </div>
        <button className="plaid-query-button" disabled={!backendConfigured || loading} onClick={queryPlaidSandbox} type="button">
          {loading ? "Consultando…" : "Consultar API"}
        </button>
      </div>

      {!backendConfigured && (
        <p className="plaid-notice" role="status">
          Backend ainda não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no cliente; os segredos PLAID_* ficam somente no Supabase.
        </p>
      )}
      {error && <p className="plaid-error" role="alert">{error}</p>}

      {result && (
        <div className="plaid-result" aria-live="polite">
          <p className="plaid-result-summary">
            Resposta de <strong>{result.source}</strong> · {result.accounts.length} contas · {result.totalTransactions} transações no período {result.periodStart} a {result.periodEnd}.
            {" "}Consultado em {new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(result.queriedAt))}.
          </p>
          <h3>Contas retornadas</h3>
          <div className="plaid-account-list">{renderAccounts(result)}</div>
          <h3>Transações mais recentes ({Math.min(result.totalTransactions, 100)} de {result.totalTransactions})</h3>
          {transactions.length === 0 ? (
            <p className="plaid-notice">A API não retornou transações no período consultado.</p>
          ) : (
            <div className="plaid-table-wrap">
              <table className="plaid-table">
                <thead><tr><th>Data</th><th>Descrição</th><th>Conta</th><th>Categoria</th><th>Status</th><th>Valor</th></tr></thead>
                <tbody>
                  {transactions.map((transaction) => {
                    const currency = transaction.isoCurrencyCode ?? transaction.unofficialCurrencyCode;
                    return (
                      <tr key={transaction.transactionId}>
                        <td>{transaction.date}</td>
                        <td>{transaction.merchantName ?? transaction.name}</td>
                        <td>{accountNames.get(transaction.accountId) ?? "Conta"}</td>
                        <td>{transaction.category ?? "Não informada"}</td>
                        <td>{transaction.pending ? "Pendente" : "Confirmada"}</td>
                        <td>{transaction.amount > 0 ? "−" : "+"}{formatAmount(Math.abs(transaction.amount), currency, null)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
