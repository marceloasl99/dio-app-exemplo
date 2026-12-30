import type { Dispatch, SetStateAction } from "react";
import {
  filterTransactions,
  summarizeTransactions,
  topCategories,
  transactionsByMonth
} from "../lib/finance/calculations";
import { formatDate, formatMoney, monthName } from "../lib/finance/formatting";
import type { Currency, FinanceDataset, FinanceFilters } from "../lib/finance/types";

export type DashboardTab = "resumo" | "contas" | "extrato" | "analise";

interface FinanceOverviewProps {
  dataset: FinanceDataset;
  filters: FinanceFilters;
  setFilters: Dispatch<SetStateAction<FinanceFilters>>;
  tab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
}

const CURRENCIES: Currency[] = ["BRL", "USD", "EUR"];

const TABS: Array<{ id: DashboardTab; label: string; glyph: string }> = [
  { id: "resumo", label: "Resumo", glyph: "◈" },
  { id: "contas", label: "Contas", glyph: "▦" },
  { id: "extrato", label: "Extrato", glyph: "↕" },
  { id: "analise", label: "Análise", glyph: "◔" }
];

function monthKeysBetween(startDate: string, endDate: string): string[] {
  const [startYear, startMonth] = startDate.split("-").map(Number);
  const [endYear, endMonth] = endDate.split("-").map(Number);
  const months: string[] = [];
  let year = startYear;
  let month = startMonth;
  while (year < endYear || (year === endYear && month <= endMonth)) {
    months.push(`${year}-${String(month).padStart(2, "0")}`);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }
  return months;
}

function monthPeriodLabel(date: string): string {
  const [year, month] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" })
    .format(new Date(year, month - 1, 1));
}

function currencySymbol(currency: string): string {
  return currency === "BRL" ? "R$" : currency === "USD" ? "$" : "€";
}

export default function FinanceOverview({ dataset, filters, setFilters, tab, onTabChange }: FinanceOverviewProps) {
  const visible = filterTransactions(dataset, filters);
  const totals = summarizeTransactions(visible);
  const balances = CURRENCIES.map((currency) => {
    const accounts = dataset.accounts.filter((account) =>
      account.classification === "asset" &&
      account.currency === currency
    );
    return {
      currency,
      balanceCents: accounts.every((account) => account.availableBalanceCents !== null)
        ? accounts.reduce((sum, account) => sum + (account.availableBalanceCents ?? 0), 0)
        : null,
      accounts: accounts.length
    };
  }).filter((entry) => entry.accounts > 0);
  const debts = CURRENCIES.map((currency) => {
    const accounts = dataset.accounts.filter((account) =>
      account.classification === "liability" && account.currency === currency
    );
    return {
      currency,
      accounts
    };
  }).filter((entry) => entry.accounts.length > 0);

  const chartCurrency = filters.currency === "all" ? "BRL" : filters.currency;
  const monthly = transactionsByMonth(dataset.transactions, chartCurrency as Currency);
  const chartMax = Math.max(...monthly.map((month) => month.outflowsCents), 1);
  const monthlyByYear = [...new Set(monthly.map((month) => month.month.slice(0, 4)))]
    .map((year) => ({
      year,
      months: monthly.filter((month) => month.month.startsWith(`${year}-`))
    }));
  const monthOptions = monthKeysBetween(dataset.metadata.periodStart, dataset.metadata.periodEnd)
    .map((key) => ({ key, label: monthName(key) }));
  const categories = [...new Set(dataset.transactions.map((transaction) => transaction.category))].sort();
  const currencyOptions = [...new Set(dataset.transactions.map((transaction) => transaction.currency))].sort();
  const analysisCurrencies = (filters.currency === "all" ? CURRENCIES : [filters.currency as Currency])
    .map((currency) => {
      const rows = topCategories(visible, currency).slice(0, 5);
      const max = rows[0]?.amountCents ?? 0;
      const summary = totals.find((total) => total.currency === currency);
      return { currency, rows, max, summary };
    })
    .filter((entry) => entry.rows.length > 0 || entry.summary);

  function changeFilter(key: keyof FinanceFilters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function selectAccount(accountId: string) {
    setFilters((current) => ({ ...current, accountId }));
    onTabChange("extrato");
  }

  function resetFilters() {
    setFilters({
      month: "all",
      category: "all",
      accountId: "all",
      currency: "all",
      status: "all",
      search: ""
    });
  }

  return (
    <section className="finance-overview" id="dashboard" aria-label="Dashboard financeiro fictício">
      <div className="overview-heading">
        <div>
          <p className="eyebrow">SEU RESUMO FINANCEIRO</p>
          <h2>Dois anos, com clareza.</h2>
        </div>
        <span className="period-pill">{monthPeriodLabel(dataset.metadata.periodStart)} — {monthPeriodLabel(dataset.metadata.periodEnd)}</span>
      </div>

      <div className="dashboard-tabs" role="tablist" aria-label="Seções do dashboard">
        {TABS.map((item) => (
          <button
            aria-selected={tab === item.id}
            className={tab === item.id ? "dashboard-tab active" : "dashboard-tab"}
            key={item.id}
            onClick={() => onTabChange(item.id)}
            role="tab"
            type="button"
          >
            <span className="tab-glyph" aria-hidden="true">{item.glyph}</span>
            {item.label}
          </button>
        ))}
      </div>

      {tab === "resumo" && (
        <div className="tab-panel" role="tabpanel">
          <section className="balance-section" id="accounts">
            <div className="section-title">
              <h3>Dinheiro disponível</h3>
              <span>Por moeda · posição em {dataset.metadata.periodEnd.split("-").reverse().join("/")}</span>
            </div>
            <div className="balance-grid">
              {balances.map((entry) => (
                <article className="balance-tile" key={entry.currency}>
                  <span className={`currency-symbol ${entry.currency.toLowerCase()}`}>{currencySymbol(entry.currency)}</span>
                  <div>
                    <small>{entry.currency} · {entry.accounts} conta(s)</small>
                    <strong>{entry.balanceCents === null ? "Não informado" : formatMoney(entry.balanceCents, entry.currency)}</strong>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section>
            <div className="section-title">
              <h3>Fluxo do período filtrado</h3>
              <span>{visible.length} de {dataset.transactions.length} movimentações</span>
            </div>
            <div className="flow-cards">
              {totals.map((total) => (
                <article className="flow-card" key={total.currency}>
                  <div className="flow-card-header">
                    <span>{total.currency}</span>
                    <small>{total.confirmedCount} confirmadas</small>
                  </div>
                  <div className="flow-line inflow"><span>Entradas</span><strong>+{formatMoney(total.inflowsCents, total.currency)}</strong></div>
                  <div className="flow-line outflow"><span>Saídas</span><strong>−{formatMoney(total.outflowsCents, total.currency)}</strong></div>
                  <div className="flow-line"><span>Consumo</span><strong>{formatMoney(total.expenseCents, total.currency)}</strong></div>
                  <div className="flow-line"><span>Transferências internas</span><strong>{formatMoney(total.internalTransferCents, total.currency)}</strong></div>
                  <div className="flow-line"><span>Pagamentos de dívidas</span><strong>{formatMoney(total.debtPaymentCents, total.currency)}</strong></div>
                  {total.pendingCount > 0 && (
                    <div className="pending-summary">
                      {total.pendingCount} pendente(s) · saídas {formatMoney(total.pendingOutflowsCents, total.currency)} (fora dos totais confirmados)
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>

          <section>
            <div className="section-title">
              <h3>Saídas por mês</h3>
              <span>Clique em uma coluna para filtrar o extrato</span>
            </div>
            <div className="month-chart-card">
              <div className="chart-heading">
                <div><h4>Movimentação mês a mês</h4><p>Saídas confirmadas em {chartCurrency}; selecione uma coluna para filtrar.</p></div>
                <span className="chart-legend"><i /> Saídas</span>
              </div>
              <div className="month-chart-timeline" role="group" aria-label="Filtrar o extrato por mês">
                {monthlyByYear.map(({ year, months }) => (
                  <div className="month-chart-year" key={year}>
                    <span className="month-chart-year-label">{year}</span>
                    <div className="month-chart">
                      {months.map((month) => {
                        const height = month.outflowsCents ? Math.max(8, (month.outflowsCents / chartMax) * 90) : 3;
                        return (
                          <button
                            aria-label={`Filtrar ${monthName(month.month)}`}
                            aria-pressed={filters.month === month.month}
                            className={filters.month === month.month ? "month-column active" : "month-column"}
                            key={month.month}
                            onClick={() => {
                              changeFilter("month", filters.month === month.month ? "all" : month.month);
                              if (filters.month !== month.month) onTabChange("extrato");
                            }}
                            type="button"
                          >
                            <span className="bar" style={{ height: `${height}px` }} />
                            <small>{month.month.slice(5)}</small>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === "contas" && (
        <div className="tab-panel" role="tabpanel">
          <section>
            <div className="section-title">
              <h3>Contas de depósito</h3>
              <span>Disponível não informado quando ausente · clique para ver o extrato</span>
            </div>
            <div className="account-grid">
              {dataset.accounts.filter((account) => account.classification === "asset").map((account) => (
                <button
                  className={filters.accountId === account.id ? "account-tile selected-account" : "account-tile"}
                  key={account.id}
                  onClick={() => selectAccount(filters.accountId === account.id ? "all" : account.id)}
                  type="button"
                >
                  <div className="account-tile-top">
                    <span className="account-symbol">{currencySymbol(account.currency)}</span>
                    <span className="type-tag">{account.subtype}</span>
                  </div>
                  <strong className="account-tile-name">{account.name}</strong>
                  <p className="account-amount">{formatMoney(account.balanceCents, account.currency)}</p>
                  <div className="account-meta">
                    <span>Disponível</span>
                    <strong>{account.availableBalanceCents === null ? "Não informado" : formatMoney(account.availableBalanceCents, account.currency)}</strong>
                  </div>
                </button>
              ))}
            </div>
          </section>

          <section>
            <div className="section-title">
              <h3>Dívidas e limites</h3>
              <span>Não representam dinheiro disponível</span>
            </div>
            <div className="account-grid">
              {debts.flatMap((debt) => debt.accounts.map((account) => (
                <article className="account-tile liability" key={account.id}>
                  <div className="account-tile-top">
                    <span className="account-symbol">{account.type === "credit" ? "CC" : "↘"}</span>
                    <span className="type-tag">Dívida</span>
                  </div>
                  <strong className="account-tile-name">{account.name}</strong>
                  <p className="account-amount">{formatMoney(account.balanceCents, account.currency)}</p>
                  <div className="account-meta">
                    <span>{account.type === "credit" ? "Limite disponível" : "Disponível"}</span>
                    <strong>
                      {account.type === "credit"
                        ? account.availableCreditCents === null ? "Não informado" : formatMoney(account.availableCreditCents, account.currency)
                        : account.availableBalanceCents === null ? "Não informado" : formatMoney(account.availableBalanceCents, account.currency)}
                    </strong>
                  </div>
                  {account.creditLimitCents !== null && (
                    <div className="account-meta">
                      <span>Limite total</span>
                      <strong>{formatMoney(account.creditLimitCents, account.currency)}</strong>
                    </div>
                  )}
                </article>
              )))}
            </div>
          </section>
        </div>
      )}

      {tab === "extrato" && (
        <div className="tab-panel" role="tabpanel">
          <section className="activity-section" id="transactions">
            <div className="section-title activity-title">
              <div>
                <h3>Extrato</h3>
                <span>{visible.length} de {dataset.transactions.length} movimentações no filtro</span>
              </div>
              <button className="text-button" onClick={resetFilters} type="button">Limpar filtros</button>
            </div>

            <div className="filter-toolbar">
              <label>
                <span>Mês</span>
                <select aria-label="Filtrar por mês" value={filters.month} onChange={(event) => changeFilter("month", event.target.value)}>
                  <option value="all">Todo o período (24 meses)</option>
                  {monthOptions.map((month) => <option key={month.key} value={month.key}>{month.label}</option>)}
                </select>
              </label>
              <label>
                <span>Categoria</span>
                <select aria-label="Filtrar por categoria" value={filters.category} onChange={(event) => changeFilter("category", event.target.value)}>
                  <option value="all">Todas</option>
                  {categories.map((category) => <option key={category} value={category}>{category}</option>)}
                </select>
              </label>
              <label>
                <span>Conta</span>
                <select aria-label="Filtrar por conta" value={filters.accountId} onChange={(event) => changeFilter("accountId", event.target.value)}>
                  <option value="all">Todas</option>
                  {dataset.accounts.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}
                </select>
              </label>
              <label>
                <span>Moeda</span>
                <select aria-label="Filtrar por moeda" value={filters.currency} onChange={(event) => changeFilter("currency", event.target.value)}>
                  <option value="all">Todas</option>
                  {currencyOptions.map((currency) => <option key={currency} value={currency}>{currency}</option>)}
                </select>
              </label>
              <label>
                <span>Situação</span>
                <select aria-label="Filtrar por situação" value={filters.status} onChange={(event) => changeFilter("status", event.target.value)}>
                  <option value="all">Todas</option>
                  <option value="confirmed">Confirmadas</option>
                  <option value="pending">Pendentes</option>
                </select>
              </label>
              <label className="search-field">
                <span>Buscar</span>
                <input
                  aria-label="Buscar no extrato"
                  onChange={(event) => changeFilter("search", event.target.value)}
                  placeholder="Descrição ou categoria"
                  type="search"
                  value={filters.search}
                />
              </label>
            </div>

            <div className="transaction-list" aria-live="polite">
              {visible.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">⌕</span>
                  <strong>Nenhuma movimentação nesse recorte</strong>
                  <p>Experimente limpar ou alterar os filtros.</p>
                </div>
              ) : visible.slice(0, 60).map((transaction) => {
                const account = dataset.accounts.find((entry) => entry.id === transaction.accountId);
                return (
                  <article className={transaction.pending ? "transaction-row pending" : "transaction-row"} key={transaction.id}>
                    <span className={`transaction-mark ${transaction.movementType}`}>{transaction.movementType === "income" ? "↙" : transaction.movementType === "internal_transfer" ? "⇄" : transaction.movementType === "debt_payment" ? "▤" : "↗"}</span>
                    <div className="transaction-description">
                      <strong>{transaction.description}</strong>
                      <small>{account?.name ?? "Conta"} · {transaction.category} · {formatDate(transaction.date, { year: undefined })}</small>
                    </div>
                    <span className={transaction.pending ? "status-tag pending-tag" : "status-tag"}>{transaction.pending ? "Pendente" : "Confirmada"}</span>
                    <strong className={transaction.amountCents > 0 ? "transaction-amount expense-amount" : "transaction-amount income-amount"}>
                      {transaction.amountCents > 0 ? "−" : "+"}{formatMoney(Math.abs(transaction.amountCents), transaction.currency)}
                    </strong>
                  </article>
                );
              })}
              {visible.length > 60 && <p className="list-limit">Exibindo 60 de {visible.length}; refine os filtros para ver menos registros.</p>}
            </div>
          </section>
        </div>
      )}

      {tab === "analise" && (
        <div className="tab-panel" role="tabpanel">
          <section>
            <div className="section-title">
              <h3>Maiores categorias de consumo</h3>
              <span>Respeita os filtros do extrato · transferências e dívidas excluídas</span>
            </div>
            {analysisCurrencies.length === 0 ? (
              <div className="analysis-empty">Nenhum gasto confirmado nesse recorte. Ajuste os filtros e tente novamente.</div>
            ) : (
              <div className="analysis-grid">
                {analysisCurrencies.map(({ currency, rows, max, summary }) => (
                  <article className="analysis-card" key={currency}>
                    <h4>{currency}</h4>
                    <span>{summary ? `${summary.confirmedCount} registros confirmados` : "sem registros"}</span>
                    <p className="analysis-total">
                      {summary ? formatMoney(summary.expenseCents, currency) : "—"}
                    </p>
                    {rows.map((entry) => (
                      <div className="category-bar-row" key={entry.category}>
                        <span className="bar-label">{entry.category}</span>
                        <span className="bar-value">{formatMoney(entry.amountCents, currency)} · {entry.count}</span>
                        <span className="category-bar-track">
                          <span
                            className="category-bar-fill"
                            style={{ width: `${max > 0 ? Math.max(4, (entry.amountCents / max) * 100) : 0}%` }}
                          />
                        </span>
                      </div>
                    ))}
                  </article>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="section-title">
              <h3>Resumo do recorte</h3>
              <span>Entradas e saídas confirmadas por moeda</span>
            </div>
            <div className="flow-cards">
              {totals.map((total) => (
                <article className="flow-card" key={total.currency}>
                  <div className="flow-card-header">
                    <span>{total.currency}</span>
                    <small>{total.confirmedCount} confirmadas</small>
                  </div>
                  <div className="flow-line inflow"><span>Entradas</span><strong>+{formatMoney(total.inflowsCents, total.currency)}</strong></div>
                  <div className="flow-line outflow"><span>Saídas</span><strong>−{formatMoney(total.outflowsCents, total.currency)}</strong></div>
                  <div className="flow-line"><span>Consumo</span><strong>{formatMoney(total.expenseCents, total.currency)}</strong></div>
                  {total.pendingCount > 0 && (
                    <div className="pending-summary">
                      {total.pendingCount} pendente(s) fora dos totais confirmados
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      <p className="source-note">Fonte desta tela: arquivo JSON local de dados sintéticos de 01/01/2025 a 31/12/2026. A consulta Plaid Sandbox é apresentada separadamente.</p>
    </section>
  );
}
