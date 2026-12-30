import { useMemo, useState } from "react";
import {
  summarizeTransactions,
  topCategories,
  transactionsByMonth
} from "../lib/finance/calculations";
import { formatMoney, monthName } from "../lib/finance/formatting";
import type { Currency, FinanceDataset } from "../lib/finance/types";

const CURRENCIES: Currency[] = ["BRL", "USD", "EUR"];
const PALETTE = [
  "#6366f1", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6",
  "#06b6d4", "#f97316", "#ec4899", "#84cc16", "#eab308"
];
const LINE_W = 760;
const LINE_H = 210;
const LINE_PAD_TOP = 14;
const LINE_PAD_BOTTOM = 30;
const CURRENCY_FLAGS: Record<Currency, string> = { BRL: "🇧🇷", USD: "🇺🇸", EUR: "🇪🇺" };

interface AnalyticsDashboardProps {
  dataset: FinanceDataset;
}

function shortMonth(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "short" })
    .format(new Date(year, monthNumber - 1, 1));
}

function pct(part: number, total: number): string {
  return total > 0 ? `${((part / total) * 100).toFixed(1).replace(".", ",")}%` : "—";
}

interface BarDatum {
  label: string;
  amountCents: number;
  count: number;
  color: string;
  extra?: string;
}

function HBars({ data, currency, empty }: { data: BarDatum[]; currency: Currency; empty: string }) {
  const max = Math.max(...data.map((item) => item.amountCents), 1);
  if (!data.length) return <p className="insight-empty">{empty}</p>;
  return (
    <div className="hbar-list">
      {data.map((item, index) => (
        <div className="hbar-row" key={`${item.label}-${index}`}>
          <span className="hbar-label" title={item.label}>{item.label}</span>
          <span className="hbar-track">
            <span
              className="hbar-fill"
              style={{ width: `${Math.max((item.amountCents / max) * 100, 2)}%`, background: item.color }}
            />
          </span>
          <span className="hbar-value">{formatMoney(item.amountCents, currency)}</span>
          <span className="chart-tip">
            <strong>{item.label}</strong>
            <span>Total: {formatMoney(item.amountCents, currency)}</span>
            <span>{item.count} registro(s){item.extra ? ` · ${item.extra}` : ""}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsDashboard({ dataset }: AnalyticsDashboardProps) {
  const [currency, setCurrency] = useState<Currency>("BRL");
  const [hoverMonth, setHoverMonth] = useState<number | null>(null);
  const [hoverSlice, setHoverSlice] = useState<number | null>(null);
  const [openYear, setOpenYear] = useState<string | null>(null);

  const confirmed = useMemo(
    () => dataset.transactions.filter((transaction) => !transaction.pending),
    [dataset.transactions]
  );
  const scoped = useMemo(
    () => confirmed.filter((transaction) => transaction.currency === currency),
    [confirmed, currency]
  );

  const categoryRows = useMemo(() => {
    const all = topCategories(scoped, currency);
    const total = all.reduce((sum, item) => sum + item.amountCents, 0);
    return {
      total,
      top: all.slice(0, 7).map((item, index) => ({
        label: item.category,
        amountCents: item.amountCents,
        count: item.count,
        color: PALETTE[index % PALETTE.length],
        extra: pct(item.amountCents, total)
      }))
    };
  }, [scoped, currency]);

  const incomeRows = useMemo(() => {
    const totals = new Map<string, { amountCents: number; count: number }>();
    scoped
      .filter((transaction) => transaction.amountCents < 0)
      .forEach((transaction) => {
        const current = totals.get(transaction.category) ?? { amountCents: 0, count: 0 };
        current.amountCents += Math.abs(transaction.amountCents);
        current.count += 1;
        totals.set(transaction.category, current);
      });
    return [...totals.entries()]
      .map(([label, value]) => ({ label, ...value }))
      .sort((a, b) => b.amountCents - a.amountCents)
      .slice(0, 5)
      .map((item, index) => ({
        label: item.label,
        amountCents: item.amountCents,
        count: item.count,
        color: PALETTE[(index + 4) % PALETTE.length]
      }));
  }, [scoped, currency]);

  const merchantRows = useMemo(() => {
    const totals = new Map<string, { amountCents: number; count: number }>();
    scoped
      .filter((transaction) => transaction.movementType === "expense" && transaction.amountCents > 0)
      .forEach((transaction) => {
        const current = totals.get(transaction.description) ?? { amountCents: 0, count: 0 };
        current.amountCents += transaction.amountCents;
        current.count += 1;
        totals.set(transaction.description, current);
      });
    return [...totals.entries()]
      .map(([label, value]) => ({ label, ...value }))
      .sort((a, b) => b.amountCents - a.amountCents)
      .slice(0, 6)
      .map((item, index) => ({
        label: item.label,
        amountCents: item.amountCents,
        count: item.count,
        color: PALETTE[(index + 2) % PALETTE.length]
      }));
  }, [scoped, currency]);

  const yearRows = useMemo(() => {
    const years = new Map<string, { inflows: number; outflows: number; expenses: number; count: number; months: Set<string> }>();
    scoped.forEach((transaction) => {
      const year = transaction.date.slice(0, 4);
      const current = years.get(year) ?? { inflows: 0, outflows: 0, expenses: 0, count: 0, months: new Set<string>() };
      if (transaction.amountCents < 0) current.inflows += Math.abs(transaction.amountCents);
      if (transaction.amountCents > 0) current.outflows += transaction.amountCents;
      if (transaction.movementType === "expense" && transaction.amountCents > 0) current.expenses += transaction.amountCents;
      current.count += 1;
      current.months.add(transaction.date.slice(0, 7));
      years.set(year, current);
    });
    return [...years.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([year, value]) => ({
        year,
        inflows: value.inflows,
        outflows: value.outflows,
        expenses: value.expenses,
        count: value.count,
        months: value.months.size
      }));
  }, [scoped]);

  const monthly = useMemo(
    () => transactionsByMonth(dataset.transactions, currency),
    [dataset.transactions, currency]
  );

  const plotTop = LINE_PAD_TOP;
  const plotBottom = LINE_H - LINE_PAD_BOTTOM;
  const maxValue = Math.max(...monthly.flatMap((month) => [month.inflowsCents, month.outflowsCents]), 1);
  const linePoints = (pick: (month: (typeof monthly)[number]) => number) =>
    monthly.map((month, index) => ({
      x: ((index + 0.5) / monthly.length) * LINE_W,
      y: plotTop + (1 - pick(month) / maxValue) * (plotBottom - plotTop),
      month
    }));
  const inflowPoints = linePoints((month) => month.inflowsCents);
  const outflowPoints = linePoints((month) => month.outflowsCents);
  const toPath = (points: Array<{ x: number; y: number }>) =>
    points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const inflowArea = inflowPoints.length
    ? `${toPath(inflowPoints)} L${inflowPoints.at(-1)!.x.toFixed(1)},${plotBottom} L${inflowPoints[0].x.toFixed(1)},${plotBottom} Z`
    : "";
  const hovered = hoverMonth !== null ? monthly[hoverMonth] : null;

  const currencySlices = useMemo(() => {
    const expenseCounts = new Map<Currency, number>();
    dataset.transactions.forEach((transaction) => {
      if (transaction.pending || transaction.movementType !== "expense" || transaction.amountCents <= 0) return;
      expenseCounts.set(transaction.currency, (expenseCounts.get(transaction.currency) ?? 0) + 1);
    });
    const totals = summarizeTransactions(dataset.transactions)
      .map((item) => ({
        currency: item.currency,
        expenseCents: item.expenseCents,
        count: expenseCounts.get(item.currency) ?? 0
      }))
      .filter((item) => item.expenseCents > 0);
    const total = totals.reduce((sum, item) => sum + item.expenseCents, 0);
    let offset = 0;
    return totals.map((item, index) => {
      const share = total > 0 ? (item.expenseCents / total) * 100 : 0;
      const slice = { ...item, share, offset, color: PALETTE[(index + 6) % PALETTE.length] };
      offset += share;
      return slice;
    });
  }, [dataset.transactions]);
  const donutTotal = currencySlices.reduce((sum, item) => sum + item.expenseCents, 0);

  const accountRows = useMemo(() => {
    const max = Math.max(...dataset.accounts.map((account) => Math.abs(account.balanceCents)), 1);
    return dataset.accounts
      .map((account) => ({
        account,
        width: Math.max((Math.abs(account.balanceCents) / max) * 100, 3)
      }))
      .sort((a, b) => Math.abs(b.account.balanceCents) - Math.abs(a.account.balanceCents));
  }, [dataset.accounts]);

  const yearMax = Math.max(...yearRows.flatMap((row) => [row.inflows, row.outflows]), 1);

  return (
    <section className="insights-section" id="insights" aria-label="Painel de análises">
      <div className="insights-heading">
        <div>
          <p className="eyebrow">PAINEL DE ANÁLISES</p>
          <h2>Indicadores do assistente, sempre à vista</h2>
          <p>Os mesmos dados das perguntas predefinidas do MatriX Assistente, prontos em gráficos. Passe o mouse para detalhes.</p>
        </div>
        <div className="insight-currency-tabs" role="group" aria-label="Moeda das análises">
          {CURRENCIES.map((item) => (
            <button
              aria-pressed={item === currency}
              className={item === currency ? "insight-currency active" : "insight-currency"}
              key={item}
              onClick={() => { setCurrency(item); setHoverMonth(null); }}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      <div className="insights-grid">
        <article className="insight-card">
          <header className="insight-card-head">
            <h3>Gastos por categoria</h3>
            <span>Total: {formatMoney(categoryRows.total, currency)}</span>
          </header>
          <HBars currency={currency} data={categoryRows.top} empty="Sem gastos confirmados neste período." />
          <div className="insight-legend">
            {categoryRows.top.slice(0, 5).map((item) => (
              <span key={item.label}><i style={{ background: item.color }} />{item.label}</span>
            ))}
          </div>
        </article>

        <article className="insight-card">
          <header className="insight-card-head">
            <h3>Fontes de entrada</h3>
            <span>{currency}</span>
          </header>
          <HBars currency={currency} data={incomeRows} empty="Sem entradas confirmadas nesta moeda." />
        </article>

        <article className="insight-card">
          <header className="insight-card-head">
            <h3>Maiores estabelecimentos</h3>
            <span>Consumo confirmado</span>
          </header>
          <HBars currency={currency} data={merchantRows} empty="Sem consumo confirmado nesta moeda." />
        </article>

        <article className="insight-card insight-card-wide">
          <header className="insight-card-head">
            <h3>Gastos por ano</h3>
            <span>Entradas × saídas · clique em um ano para ver os 12 meses</span>
          </header>
          <div className="year-chart" role="img" aria-label={`Gastos por ano em ${currency}`}>
            {yearRows.map((row) => (
              <button
                aria-expanded={openYear === row.year}
                className={openYear === row.year ? "year-col active" : "year-col"}
                key={row.year}
                onClick={() => setOpenYear((current) => (current === row.year ? null : row.year))}
                type="button"
              >
                <div className="year-bars">
                  <span
                    className="year-bar inflow"
                    style={{ height: `${Math.max((row.inflows / yearMax) * 100, row.inflows ? 4 : 0)}%` }}
                  />
                  <span
                    className="year-bar outflow"
                    style={{ height: `${Math.max((row.outflows / yearMax) * 100, row.outflows ? 4 : 0)}%` }}
                  />
                  <span className="chart-tip">
                    <strong>{row.year}</strong>
                    <span>Entradas: +{formatMoney(row.inflows, currency)}</span>
                    <span>Saídas: −{formatMoney(row.outflows, currency)}</span>
                    <span>Saldo: {formatMoney(row.inflows - row.outflows, currency)}</span>
                    <span>{row.count} registros · {row.months} meses · gasto médio {formatMoney(Math.round(row.expenses / Math.max(row.months, 1)), currency)}/mês</span>
                    <span>Clique para ver os 12 meses</span>
                  </span>
                </div>
                <small>{row.year}{openYear === row.year ? " ▲" : " ▾"}</small>
              </button>
            ))}
          </div>
          {openYear && (
            <div className="year-months" role="group" aria-label={`Meses de ${openYear} em ${currency}`}>
              {monthly.filter((month) => month.month.startsWith(`${openYear}-`)).map((month) => {
                const monthMax = Math.max(...monthly.filter((item) => item.month.startsWith(`${openYear}-`)).flatMap((item) => [item.inflowsCents, item.outflowsCents]), 1);
                return (
                  <div className="ym-col" key={month.month}>
                    <div className="ym-bars">
                      <span className="ym-bar inflow" style={{ height: `${Math.max((month.inflowsCents / monthMax) * 100, month.inflowsCents ? 5 : 0)}%` }} />
                      <span className="ym-bar outflow" style={{ height: `${Math.max((month.outflowsCents / monthMax) * 100, month.outflowsCents ? 5 : 0)}%` }} />
                      <span className="chart-tip">
                        <strong>{monthName(month.month)}</strong>
                        <span className="tip-income">Entradas: +{formatMoney(month.inflowsCents, currency)}</span>
                        <span className="tip-expense">Saídas: −{formatMoney(month.outflowsCents, currency)}</span>
                        <span>Saldo: {formatMoney(month.inflowsCents - month.outflowsCents, currency)}</span>
                        <span>{month.count} registros confirmados</span>
                      </span>
                    </div>
                    <small>{shortMonth(month.month)}</small>
                  </div>
                );
              })}
            </div>
          )}
          <div className="insight-legend">
            <span><i className="legend-dot inflow" /> Entradas</span>
            <span><i className="legend-dot outflow" /> Saídas</span>
            <span className="flow-legend-note">Passe o mouse para detalhes · clique num ano para expandir os meses</span>
          </div>
        </article>

        <article className="insight-card">
          <header className="insight-card-head">
            <h3>Gastos por moeda</h3>
            <span>{formatMoney(donutTotal, "BRL")}*</span>
          </header>
          <div className="donut-wrap">
            <svg className="donut-chart" viewBox="0 0 42 42" role="img" aria-label="Distribuição de gastos por moeda">
              <circle className="donut-track" cx="21" cy="21" r="15.915" />
              {currencySlices.map((slice, index) => (
                <circle
                  className={hoverSlice === index ? "donut-slice active" : "donut-slice"}
                  cx="21"
                  cy="21"
                  fill="none"
                  key={slice.currency}
                  onMouseEnter={() => setHoverSlice(index)}
                  onMouseLeave={() => setHoverSlice(null)}
                  r="15.915"
                  stroke={slice.color}
                  strokeDasharray={`${slice.share} ${100 - slice.share}`}
                  strokeDashoffset={25 - slice.offset}
                  strokeWidth="6"
                />
              ))}
            </svg>
            <div className="donut-center">
              {hoverSlice !== null && currencySlices[hoverSlice] ? (
                <>
                  <strong>{currencySlices[hoverSlice].currency}</strong>
                  <span>{formatMoney(currencySlices[hoverSlice].expenseCents, currencySlices[hoverSlice].currency as Currency)}</span>
                  <small>{currencySlices[hoverSlice].share.toFixed(1).replace(".", ",")}%</small>
                </>
              ) : (
                <>
                  <strong>{currencySlices.length}</strong>
                  <span>moedas</span>
                </>
              )}
            </div>
          </div>
          <div className="donut-legend">
            {currencySlices.map((slice, index) => (
              <button
                className={hoverSlice === index ? "donut-legend-item active" : "donut-legend-item"}
                key={slice.currency}
                onMouseEnter={() => setHoverSlice(index)}
                onMouseLeave={() => setHoverSlice(null)}
                title={`${CURRENCY_FLAGS[slice.currency as Currency] ?? ""} ${slice.currency}: ${formatMoney(slice.expenseCents, slice.currency as Currency)} em ${slice.count} lançamento(s) de consumo`}
                type="button"
              >
                <i style={{ background: slice.color }} />
                {CURRENCY_FLAGS[slice.currency as Currency] ?? ""} {slice.currency}
                <strong>{formatMoney(slice.expenseCents, slice.currency as Currency)}</strong>
                <span>{slice.count} reg. · {slice.share.toFixed(0)}%</span>
              </button>
            ))}
          </div>
          <p className="insight-note">* Total exibido em BRL apenas como referência; cada moeda é somada separadamente, sem conversão.</p>
        </article>

        <article className="insight-card">
          <header className="insight-card-head">
            <h3>Saldos por conta</h3>
            <span>{dataset.accounts.length} contas</span>
          </header>
          <div className="acct-list">
            {accountRows.map(({ account, width }) => {
              const isDebt = account.classification === "liability";
              return (
                <div className="acct-row" key={account.id}>
                  <span className="hbar-label" title={account.name}>{account.name}</span>
                  <span className="hbar-track">
                    <span
                      className="hbar-fill"
                      style={{
                        width: `${width}%`,
                        background: isDebt
                          ? "linear-gradient(90deg,#f97316,#ef4444)"
                          : `linear-gradient(90deg,${PALETTE[account.id.length % PALETTE.length]},${PALETTE[(account.id.length + 3) % PALETTE.length]})`
                      }}
                    />
                  </span>
                  <span className="hbar-value">{formatMoney(Math.abs(account.balanceCents), account.currency)}</span>
                  <span className="chart-tip">
                    <strong>{account.name}</strong>
                    <span>{isDebt ? "Dívida" : "Dinheiro disponível"} · {account.currency}</span>
                    <span>Saldo: {formatMoney(account.balanceCents, account.currency)}</span>
                    <span>
                      {account.availableBalanceCents !== null
                        ? `Disponível: ${formatMoney(account.availableBalanceCents, account.currency)}`
                        : "Disponível: não informado"}
                    </span>
                    {account.creditLimitCents !== null && (
                      <span>Limite: {formatMoney(account.creditLimitCents, account.currency)}</span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        <article className="insight-card insight-card-wide">
          <header className="insight-card-head">
            <h3>Evolução de entradas e saídas</h3>
            <span>24 meses · {currency} · valores confirmados</span>
          </header>
          <div className="insight-linechart-wrap">
            <svg
              aria-label={`Evolução mensal de entradas e saídas em ${currency}`}
              className="insight-linechart"
              preserveAspectRatio="xMidYMid meet"
              role="img"
              viewBox={`0 0 ${LINE_W} ${LINE_H}`}
            >
              {[0.25, 0.5, 0.75].map((ratio) => {
                const y = plotTop + (1 - ratio) * (plotBottom - plotTop);
                return <line className="flow-gridline" key={ratio} x1="0" x2={LINE_W} y1={y} y2={y} />;
              })}
              {hoverMonth !== null && inflowPoints[hoverMonth] && (
                <line
                  className="insight-hover-line"
                  x1={inflowPoints[hoverMonth].x}
                  x2={inflowPoints[hoverMonth].x}
                  y1={plotTop}
                  y2={plotBottom}
                />
              )}
              {inflowArea && <path className="flow-area inflow" d={inflowArea} />}
              <path className="flow-line inflow" d={toPath(inflowPoints)} />
              <path className="flow-line outflow" d={toPath(outflowPoints)} />
              {inflowPoints.map((point, index) => (
                <circle
                  className="insight-hover-dot"
                  cx={point.x}
                  cy={point.y}
                  key={point.month.month}
                  onMouseEnter={() => setHoverMonth(index)}
                  onMouseLeave={() => setHoverMonth(null)}
                  r="10"
                />
              ))}
              {inflowPoints.map((point, index) => (
                <text className="flow-axis-label" key={`l-${index}`} textAnchor="middle" x={point.x} y={LINE_H - 8}>
                  {index % 2 === 0 ? shortMonth(point.month.month) : ""}
                </text>
              ))}
            </svg>
            {hovered && hoverMonth !== null && (
              <div
                className="insight-line-tooltip"
                style={{ left: `${(inflowPoints[hoverMonth].x / LINE_W) * 100}%` }}
              >
                <strong>{monthName(hovered.month)}</strong>
                <span className="tip-income">Entradas: +{formatMoney(hovered.inflowsCents, currency)}</span>
                <span className="tip-expense">Saídas: −{formatMoney(hovered.outflowsCents, currency)}</span>
                <span>Saldo: {formatMoney(hovered.inflowsCents - hovered.outflowsCents, currency)}</span>
                <span>{hovered.count} registros confirmados</span>
              </div>
            )}
          </div>
          <div className="insight-legend">
            <span><i className="legend-dot inflow" /> Entradas</span>
            <span><i className="legend-dot outflow" /> Saídas</span>
            <span className="flow-legend-note">Passe o mouse sobre a linha para ver cada mês</span>
          </div>
        </article>
      </div>
    </section>
  );
}
