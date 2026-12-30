import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  summarizeTransactions,
  topCategories,
  transactionsByMonth
} from "../lib/finance/calculations";
import { formatMoney, monthName } from "../lib/finance/formatting";
import type { Currency, FinanceDataset } from "../lib/finance/types";

const CURRENCIES: Currency[] = ["BRL", "USD", "EUR"];
const PALETTE = [
  "#0e6b52", "#2563eb", "#d97706", "#7c3aed", "#0891b2",
  "#dc2626", "#db2777", "#65a30d", "#ea580c", "#4f46e5"
];
const DEFAULT_LINE_W = 1040;
const LINE_H = 240;
const LINE_PAD_LEFT = 64;
const LINE_PAD_RIGHT = 16;
const LINE_PAD_TOP = 16;
const LINE_PAD_BOTTOM = 32;
const CURRENCY_FLAGS: Record<Currency, string> = { BRL: "🇧🇷", USD: "🇺🇸", EUR: "🇪🇺" };

interface AnalyticsDashboardProps {
  dataset: FinanceDataset;
  onOpenMonth?: (month: string) => void;
  onSelectCategory?: (category: string, currency: Currency) => void;
  onSelectAccount?: (accountId: string) => void;
}

function shortMonth(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "short" })
    .format(new Date(year, monthNumber - 1, 1));
}

function compactMoney(cents: number, currency: Currency): string {
  const value = cents / 100;
  const symbol = currency === "BRL" ? "R$" : currency === "USD" ? "US$" : "€";
  if (Math.abs(value) >= 1000) {
    return `${symbol} ${(value / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}k`;
  }
  return `${symbol} ${value.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`;
}

function pct(part: number, total: number): string {
  return total > 0 ? `${((part / total) * 100).toFixed(1).replace(".", ",")}%` : "—";
}

function signedPct(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded >= 0 ? "+" : ""}${rounded.toFixed(1).replace(".", ",")}%`;
}

interface BarDatum {
  label: string;
  amountCents: number;
  count: number;
  color: string;
  subtitle?: string;
  extra?: string;
  metaLines: string[];
  onClick?: () => void;
}

function HBars({ data, currency, empty }: { data: BarDatum[]; currency: Currency; empty: string }) {
  const max = Math.max(...data.map((item) => item.amountCents), 1);
  if (!data.length) return <p className="insight-empty">{empty}</p>;
  return (
    <div className="hbar-list">
      {data.map((item, index) => {
        const content = (
          <>
            <span className="hbar-label" title={item.label}>{item.label}</span>
            <span className="hbar-track">
              <span
                className="hbar-fill"
                style={{ width: `${Math.max((item.amountCents / max) * 100, 2)}%`, background: item.color }}
              />
            </span>
            <span className="hbar-value">{formatMoney(item.amountCents, currency)}</span>
            <span className="chart-tip" role="tooltip">
              <strong>{item.label}</strong>
              {item.subtitle && <span className="tip-sub">{item.subtitle}</span>}
              <span>Total: {formatMoney(item.amountCents, currency)}{item.extra ? ` (${item.extra})` : ""}</span>
              {item.metaLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
              {item.onClick && <span className="tip-hint-inline">Clique para ver no extrato</span>}
            </span>
          </>
        );
        if (item.onClick) {
          return (
            <button
              className="hbar-row hbar-row-interactive"
              key={`${item.label}-${index}`}
              onClick={item.onClick}
              type="button"
            >
              {content}
            </button>
          );
        }
        return (
          <div className="hbar-row" key={`${item.label}-${index}`} tabIndex={0}>
            {content}
          </div>
        );
      })}
    </div>
  );
}

export default function AnalyticsDashboard({
  dataset,
  onOpenMonth,
  onSelectCategory,
  onSelectAccount
}: AnalyticsDashboardProps) {
  const rawId = useId();
  const gradientId = `ad-${rawId.replace(/:/g, "")}-in`;
  const [currency, setCurrency] = useState<Currency>("BRL");
  const [hoverMonth, setHoverMonth] = useState<number | null>(null);
  const [hoverSlice, setHoverSlice] = useState<number | null>(null);
  const [openYear, setOpenYear] = useState<string | null>(null);
  const lineStageRef = useRef<HTMLDivElement>(null);
  const [lineWidth, setLineWidth] = useState(DEFAULT_LINE_W);

  useEffect(() => {
    const element = lineStageRef.current;
    if (!element) return;
    const measure = () => {
      const next = Math.round(element.getBoundingClientRect().width);
      if (next > 0) setLineWidth(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = Math.round(entries[0]?.contentRect.width ?? 0);
      if (width > 0) setLineWidth(width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const svgWidth = Math.max(320, lineWidth);

  const confirmed = useMemo(
    () => dataset.transactions.filter((transaction) => !transaction.pending),
    [dataset.transactions]
  );
  const scoped = useMemo(
    () => confirmed.filter((transaction) => transaction.currency === currency),
    [confirmed, currency]
  );
  const totalMonthCount = useMemo(
    () => Math.max(transactionsByMonth(dataset.transactions, currency).length, 1),
    [dataset.transactions, currency]
  );

  const categoryRows = useMemo(() => {
    const all = topCategories(scoped, currency);
    const total = all.reduce((sum, item) => sum + item.amountCents, 0);
    const topMerchantsByCat = new Map<string, Map<string, number>>();
    scoped
      .filter((transaction) => transaction.movementType === "expense" && transaction.amountCents > 0)
      .forEach((transaction) => {
        const merchantMap = topMerchantsByCat.get(transaction.category) ?? new Map<string, number>();
        merchantMap.set(
          transaction.description,
          (merchantMap.get(transaction.description) ?? 0) + transaction.amountCents
        );
        topMerchantsByCat.set(transaction.category, merchantMap);
      });

    return {
      total,
      top: all.slice(0, 7).map((item, index) => {
        const merchantMap = topMerchantsByCat.get(item.category);
        const topMerchant = merchantMap
          ? [...merchantMap.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
          : undefined;
        const ticketMedio = Math.round(item.amountCents / Math.max(item.count, 1));
        return {
          label: item.category,
          amountCents: item.amountCents,
          count: item.count,
          color: PALETTE[index % PALETTE.length],
          extra: pct(item.amountCents, total),
          metaLines: [
            `${item.count} registro(s) · ticket médio ${formatMoney(ticketMedio, currency)}`,
            ...(topMerchant ? [`Maior local: ${topMerchant}`] : [])
          ],
          onClick: onSelectCategory ? () => onSelectCategory(item.category, currency) : undefined
        };
      })
    };
  }, [scoped, currency, onSelectCategory]);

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
    const list = [...totals.entries()].map(([label, value]) => ({ label, ...value }));
    const total = list.reduce((sum, item) => sum + item.amountCents, 0);
    return list
      .sort((a, b) => b.amountCents - a.amountCents)
      .slice(0, 5)
      .map((item, index) => ({
        label: item.label,
        amountCents: item.amountCents,
        count: item.count,
        color: PALETTE[(index + 4) % PALETTE.length],
        extra: pct(item.amountCents, total),
        metaLines: [
          `${item.count} crédito(s) confirmado(s)`,
          `Média mensal (${totalMonthCount}m): ${formatMoney(Math.round(item.amountCents / totalMonthCount), currency)}`
        ]
      }));
  }, [scoped, currency, totalMonthCount]);

  const merchantRows = useMemo(() => {
    const totals = new Map<string, { amountCents: number; count: number; category: string }>();
    let totalExpenses = 0;
    scoped
      .filter((transaction) => transaction.movementType === "expense" && transaction.amountCents > 0)
      .forEach((transaction) => {
        totalExpenses += transaction.amountCents;
        const current = totals.get(transaction.description) ?? {
          amountCents: 0,
          count: 0,
          category: transaction.category
        };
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
        subtitle: item.category,
        amountCents: item.amountCents,
        count: item.count,
        color: PALETTE[(index + 2) % PALETTE.length],
        extra: pct(item.amountCents, totalExpenses),
        metaLines: [
          `${item.count} compra(s) · ticket médio ${formatMoney(Math.round(item.amountCents / Math.max(item.count, 1)), currency)}`
        ]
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
    const ordered = [...years.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([year, value]) => ({
        year,
        inflows: value.inflows,
        outflows: value.outflows,
        expenses: value.expenses,
        count: value.count,
        months: value.months.size
      }));
    return ordered.map((row, index) => {
      const previous = index > 0 ? ordered[index - 1] : null;
      const yoyExpense = previous && previous.expenses > 0
        ? ((row.expenses - previous.expenses) / previous.expenses) * 100
        : null;
      const net = row.inflows - row.outflows;
      const savingsPct = row.inflows > 0 ? (net / row.inflows) * 100 : null;
      return {
        ...row,
        net,
        savingsPct,
        previousYear: previous?.year ?? null,
        yoyExpense
      };
    });
  }, [scoped]);

  const monthly = useMemo(
    () => transactionsByMonth(dataset.transactions, currency),
    [dataset.transactions, currency]
  );

  const plotLeft = LINE_PAD_LEFT;
  const plotRight = svgWidth - LINE_PAD_RIGHT;
  const plotWidth = Math.max(120, plotRight - plotLeft);
  const plotTop = LINE_PAD_TOP;
  const plotBottom = LINE_H - LINE_PAD_BOTTOM;
  const slotWidth = monthly.length ? plotWidth / monthly.length : plotWidth;
  const maxValue = Math.max(...monthly.flatMap((month) => [month.inflowsCents, month.outflowsCents]), 1);
  const linePoints = (pick: (month: (typeof monthly)[number]) => number) =>
    monthly.map((month, index) => ({
      x: plotLeft + (index + 0.5) * slotWidth,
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
  const prevHovered = hoverMonth !== null && hoverMonth > 0 ? monthly[hoverMonth - 1] : null;
  const hoveredNet = hovered ? hovered.inflowsCents - hovered.outflowsCents : 0;
  const hoveredSavings = hovered && hovered.inflowsCents > 0
    ? (hoveredNet / hovered.inflowsCents) * 100
    : null;
  const hoveredMom = hovered && prevHovered && prevHovered.outflowsCents > 0
    ? ((hovered.outflowsCents - prevHovered.outflowsCents) / prevHovered.outflowsCents) * 100
    : null;
  const hoveredLeftPct = hoverMonth !== null && inflowPoints[hoverMonth]
    ? Math.min(Math.max((inflowPoints[hoverMonth].x / svgWidth) * 100, 15), 85)
    : 50;

  // Donut honesto: fatias proporcionais à quantidade de lançamentos de consumo (sem somar moedas diferentes!)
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
      .filter((item) => item.count > 0);
    const totalCount = totals.reduce((sum, item) => sum + item.count, 0);
    let offset = 0;
    return totals.map((item, index) => {
      const share = totalCount > 0 ? (item.count / totalCount) * 100 : 0;
      const ticketMedio = Math.round(item.expenseCents / Math.max(item.count, 1));
      const slice = {
        ...item,
        share,
        ticketMedio,
        offset,
        color: PALETTE[(index * 2) % PALETTE.length]
      };
      offset += share;
      return slice;
    });
  }, [dataset.transactions]);
  const totalExpenseRecords = currencySlices.reduce((sum, item) => sum + item.count, 0);

  const accountRows = useMemo(() => {
    const max = Math.max(...dataset.accounts.map((account) => Math.abs(account.balanceCents)), 1);
    return dataset.accounts
      .map((account) => ({
        account,
        deltaCents: account.balanceCents - account.openingBalanceCents,
        limitUsagePct: account.creditLimitCents && account.creditLimitCents > 0
          ? Math.round((account.balanceCents / account.creditLimitCents) * 100)
          : null,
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
          <p>Visualizações interativas com os mesmos dados auditáveis das perguntas do MatriX Assistente. Passe o mouse para detalhes e clique para filtrar o extrato.</p>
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
            <span>{currency} · confirmadas</span>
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

        <article className="insight-card">
          <header className="insight-card-head">
            <h3>Gastos por moeda</h3>
            <span>{totalExpenseRecords} lançamentos · sem conversão</span>
          </header>
          <div className="donut-wrap">
            <svg className="donut-chart" viewBox="0 0 42 42" role="img" aria-label="Distribuição de lançamentos de consumo por moeda">
              <circle className="donut-track" cx="21" cy="21" r="15.915" />
              {currencySlices.map((slice, index) => (
                <circle
                  className={hoverSlice === index ? "donut-slice active" : "donut-slice"}
                  cx="21"
                  cy="21"
                  fill="none"
                  key={slice.currency}
                  onClick={() => setCurrency(slice.currency)}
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
                  <strong>{CURRENCY_FLAGS[currencySlices[hoverSlice].currency]} {currencySlices[hoverSlice].currency}</strong>
                  <span>{formatMoney(currencySlices[hoverSlice].expenseCents, currencySlices[hoverSlice].currency)}</span>
                  <small>{currencySlices[hoverSlice].count} reg. · {currencySlices[hoverSlice].share.toFixed(1).replace(".", ",")}%</small>
                </>
              ) : (
                <>
                  <strong>{currencySlices.length}</strong>
                  <span>moedas isoladas</span>
                  <small>{totalExpenseRecords} reg.</small>
                </>
              )}
            </div>
          </div>
          <div className="donut-legend">
            {currencySlices.map((slice, index) => (
              <button
                className={hoverSlice === index ? "donut-legend-item active" : "donut-legend-item"}
                key={slice.currency}
                onClick={() => setCurrency(slice.currency)}
                onFocus={() => setHoverSlice(index)}
                onBlur={() => setHoverSlice(null)}
                onMouseEnter={() => setHoverSlice(index)}
                onMouseLeave={() => setHoverSlice(null)}
                type="button"
              >
                <i style={{ background: slice.color }} />
                <span>{CURRENCY_FLAGS[slice.currency]} {slice.currency}</span>
                <strong>{formatMoney(slice.expenseCents, slice.currency)}</strong>
                <small>{slice.count} reg. · ticket {formatMoney(slice.ticketMedio, slice.currency)} · {slice.share.toFixed(0)}%</small>
              </button>
            ))}
          </div>
          <p className="insight-note">As fatias representam a proporção de <strong>lançamentos</strong> por moeda. Valores financeiros nunca são somados nem convertidos entre BRL, USD e EUR.</p>
        </article>

        <article className="insight-card insight-card-wide">
          <header className="insight-card-head">
            <h3>Gastos por ano</h3>
            <span>Entradas × saídas ({currency}) · clique em um ano para expandir os 12 meses</span>
          </header>
          <div className="year-chart" role="group" aria-label={`Gastos por ano em ${currency}`}>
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
                  <span className="chart-tip year-tip" role="tooltip">
                    <strong>{row.year} · {row.months} meses</strong>
                    <span className="tip-income">Entradas: +{formatMoney(row.inflows, currency)}</span>
                    <span className="tip-expense">Saídas: −{formatMoney(row.outflows, currency)}</span>
                    <span>Consumo: {formatMoney(row.expenses, currency)}</span>
                    <span>Saldo líquido: {row.net >= 0 ? "+" : "−"}{formatMoney(Math.abs(row.net), currency)}</span>
                    {row.savingsPct !== null && (
                      <span>Taxa de economia: {signedPct(row.savingsPct)}</span>
                    )}
                    <span>Média consumo/mês: {formatMoney(Math.round(row.expenses / Math.max(row.months, 1)), currency)}</span>
                    {row.yoyExpense !== null && row.previousYear && (
                      <span className={row.yoyExpense <= 0 ? "tip-income" : "tip-expense"}>
                        Consumo vs {row.previousYear}: {signedPct(row.yoyExpense)}
                      </span>
                    )}
                    <span className="tip-hint-inline">{row.count} registros · clique para expandir</span>
                  </span>
                </div>
                <small>{row.year}{openYear === row.year ? " ▲" : " ▾"}</small>
              </button>
            ))}
          </div>
          {openYear && (() => {
            const yearMonths = monthly.filter((month) => month.month.startsWith(`${openYear}-`));
            const monthMax = Math.max(...yearMonths.flatMap((item) => [item.inflowsCents, item.outflowsCents]), 1);
            return (
              <div className="year-months" role="group" aria-label={`Meses de ${openYear} em ${currency}`}>
                {yearMonths.map((month, index) => {
                  const net = month.inflowsCents - month.outflowsCents;
                  const alignClass = index < 2 ? "tip-align-left" : index > yearMonths.length - 3 ? "tip-align-right" : "tip-align-center";
                  return (
                    <button
                      className="ym-col"
                      key={month.month}
                      onClick={() => onOpenMonth?.(month.month)}
                      type="button"
                    >
                      <div className="ym-bars">
                        <span className="ym-bar inflow" style={{ height: `${Math.max((month.inflowsCents / monthMax) * 100, month.inflowsCents ? 5 : 0)}%` }} />
                        <span className="ym-bar outflow" style={{ height: `${Math.max((month.outflowsCents / monthMax) * 100, month.outflowsCents ? 5 : 0)}%` }} />
                        <span className={`chart-tip ym-tip ${alignClass}`} role="tooltip">
                          <strong>{monthName(month.month)}</strong>
                          <span className="tip-income">Entradas: +{formatMoney(month.inflowsCents, currency)}</span>
                          <span className="tip-expense">Saídas: −{formatMoney(month.outflowsCents, currency)}</span>
                          <span>Consumo: {formatMoney(month.expenseCents, currency)}</span>
                          <span>Saldo: {net >= 0 ? "+" : "−"}{formatMoney(Math.abs(net), currency)}</span>
                          <span>{month.count} registros confirmados</span>
                          {onOpenMonth && <span className="tip-hint-inline">Clique para abrir extrato</span>}
                        </span>
                      </div>
                      <small>{shortMonth(month.month)}</small>
                    </button>
                  );
                })}
              </div>
            );
          })()}
          <div className="insight-legend">
            <span><i className="legend-dot inflow" /> Entradas</span>
            <span><i className="legend-dot outflow" /> Saídas</span>
            <span className="flow-legend-note">Passe o mouse para comparação anual · clique num ano para ver os meses</span>
          </div>
        </article>

        <article className="insight-card insight-card-wide">
          <header className="insight-card-head">
            <h3>Saldos e dívidas por conta</h3>
            <span>{dataset.accounts.length} contas · posição em {dataset.metadata.periodEnd.split("-").reverse().join("/")}</span>
          </header>
          <div className="acct-list">
            {accountRows.map(({ account, deltaCents, limitUsagePct, width }) => {
              const isDebt = account.classification === "liability";
              const barStyle = {
                width: `${width}%`,
                background: isDebt
                  ? "linear-gradient(90deg,#ea580c,#dc2626)"
                  : "linear-gradient(90deg,#16805a,#0e6b52)"
              };
              const content = (
                <>
                  <span className="hbar-label" title={account.name}>
                    {account.name}
                    <small className="acct-kind">{isDebt ? "Dívida" : account.currency}</small>
                  </span>
                  <span className="hbar-track">
                    <span className="hbar-fill" style={barStyle} />
                  </span>
                  <span className="hbar-value">{formatMoney(Math.abs(account.balanceCents), account.currency)}</span>
                  <span className="chart-tip" role="tooltip">
                    <strong>{account.name}</strong>
                    <span className="tip-sub">{isDebt ? "Passivo / Dívida" : "Ativo / Dinheiro disponível"} · {account.currency}</span>
                    <span>Saldo atual: {formatMoney(account.balanceCents, account.currency)}</span>
                    <span>Abertura (01/01/2025): {formatMoney(account.openingBalanceCents, account.currency)}</span>
                    <span className={deltaCents >= 0 ? (isDebt ? "tip-expense" : "tip-income") : (isDebt ? "tip-income" : "tip-expense")}>
                      Variação 24m: {deltaCents >= 0 ? "+" : "−"}{formatMoney(Math.abs(deltaCents), account.currency)}
                    </span>
                    <span>
                      {account.availableBalanceCents !== null
                        ? `Disponível: ${formatMoney(account.availableBalanceCents, account.currency)}`
                        : "Disponível: Não informado"}
                    </span>
                    {account.creditLimitCents !== null && (
                      <span>
                        Limite: {formatMoney(account.creditLimitCents, account.currency)}
                        {limitUsagePct !== null ? ` (${limitUsagePct}% usado)` : ""}
                      </span>
                    )}
                    {onSelectAccount && <span className="tip-hint-inline">Clique para filtrar o extrato</span>}
                  </span>
                </>
              );
              if (onSelectAccount) {
                return (
                  <button
                    className="acct-row hbar-row-interactive"
                    key={account.id}
                    onClick={() => onSelectAccount(account.id)}
                    type="button"
                  >
                    {content}
                  </button>
                );
              }
              return (
                <div className="acct-row" key={account.id} tabIndex={0}>
                  {content}
                </div>
              );
            })}
          </div>
          <p className="insight-note">Escala visual relativa ao maior valor em módulo; contas de dívida (cartão/empréstimo) não representam dinheiro disponível.</p>
        </article>

        <article className="insight-card insight-card-wide">
          <header className="insight-card-head">
            <h3>Evolução de entradas e saídas</h3>
            <span>24 meses · {currency} · valores confirmados</span>
          </header>
          <div className="insight-linechart-wrap" onMouseLeave={() => setHoverMonth(null)} ref={lineStageRef}>
            <svg
              aria-label={`Evolução mensal de entradas e saídas em ${currency}`}
              className="insight-linechart"
              height={LINE_H}
              role="img"
              viewBox={`0 0 ${svgWidth} ${LINE_H}`}
              width="100%"
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--income)" stopOpacity="0.24" />
                  <stop offset="100%" stopColor="var(--income)" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = plotTop + (1 - ratio) * (plotBottom - plotTop);
                return (
                  <g key={ratio}>
                    <line className="flow-gridline" x1={plotLeft} x2={plotRight} y1={y} y2={y} />
                    <text className="flow-y-label" textAnchor="end" x={plotLeft - 8} y={y + 3}>
                      {compactMoney(Math.round(maxValue * ratio), currency)}
                    </text>
                  </g>
                );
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
              {inflowArea && <path d={inflowArea} fill={`url(#${gradientId})`} />}
              <path className="flow-line inflow" d={toPath(inflowPoints)} />
              <path className="flow-line outflow" d={toPath(outflowPoints)} />
              {hoverMonth !== null && inflowPoints[hoverMonth] && outflowPoints[hoverMonth] && (
                <g>
                  <circle className="flow-dot-halo inflow" cx={inflowPoints[hoverMonth].x} cy={inflowPoints[hoverMonth].y} r="7.5" />
                  <circle className="flow-dot inflow" cx={inflowPoints[hoverMonth].x} cy={inflowPoints[hoverMonth].y} r="4.8" />
                  <circle className="flow-dot-halo outflow" cx={outflowPoints[hoverMonth].x} cy={outflowPoints[hoverMonth].y} r="7.5" />
                  <circle className="flow-dot outflow" cx={outflowPoints[hoverMonth].x} cy={outflowPoints[hoverMonth].y} r="4.8" />
                </g>
              )}
              {inflowPoints.map((point, index) => (
                <text
                  className={hoverMonth === index ? "flow-axis-label active" : "flow-axis-label"}
                  key={`l-${index}`}
                  textAnchor="middle"
                  x={point.x}
                  y={LINE_H - 9}
                >
                  {index % 2 === 0 ? shortMonth(point.month.month) : ""}
                </text>
              ))}
              {monthly.map((month, index) => (
                <rect
                  aria-label={`${monthName(month.month)}: entradas ${formatMoney(month.inflowsCents, currency)}, saídas ${formatMoney(month.outflowsCents, currency)}`}
                  className="flow-hit-band"
                  height={plotBottom - plotTop + 18}
                  key={`hit-${month.month}`}
                  onBlur={() => setHoverMonth((current) => (current === index ? null : current))}
                  onClick={() => onOpenMonth?.(month.month)}
                  onFocus={() => setHoverMonth(index)}
                  onKeyDown={(event) => {
                    if (onOpenMonth && (event.key === "Enter" || event.key === " ")) {
                      event.preventDefault();
                      onOpenMonth(month.month);
                    }
                  }}
                  onMouseEnter={() => setHoverMonth(index)}
                  role={onOpenMonth ? "button" : undefined}
                  tabIndex={0}
                  width={slotWidth}
                  x={plotLeft + index * slotWidth}
                  y={plotTop - 4}
                />
              ))}
            </svg>
            {hovered && hoverMonth !== null && (
              <div
                className="chart-floating-tip"
                role="tooltip"
                style={{ left: `${hoveredLeftPct}%` }}
              >
                <div className="tip-head">
                  <strong>{monthName(hovered.month)}</strong>
                  <span>{hovered.count} reg.</span>
                </div>
                <div className="tip-row">
                  <span>Entradas</span>
                  <strong className="tip-income">+{formatMoney(hovered.inflowsCents, currency)}</strong>
                </div>
                <div className="tip-row">
                  <span>Saídas totais</span>
                  <strong className="tip-expense">−{formatMoney(hovered.outflowsCents, currency)}</strong>
                </div>
                <div className="tip-row">
                  <span>Consumo</span>
                  <strong>{formatMoney(hovered.expenseCents, currency)}</strong>
                </div>
                <div className="tip-divider" />
                <div className="tip-row">
                  <span>Saldo líquido</span>
                  <strong className={hoveredNet >= 0 ? "tip-income" : "tip-expense"}>
                    {hoveredNet >= 0 ? "+" : "−"}{formatMoney(Math.abs(hoveredNet), currency)}
                  </strong>
                </div>
                {hoveredSavings !== null && (
                  <div className="tip-row">
                    <span>Taxa de economia</span>
                    <strong>{signedPct(hoveredSavings)}</strong>
                  </div>
                )}
                {hoveredMom !== null && (
                  <div className="tip-row">
                    <span>Saídas vs mês ant.</span>
                    <strong className={hoveredMom <= 0 ? "tip-income" : "tip-expense"}>
                      {signedPct(hoveredMom)}
                    </strong>
                  </div>
                )}
                {onOpenMonth && <p className="tip-hint">Clique para abrir o extrato deste mês</p>}
              </div>
            )}
          </div>
          <div className="insight-legend">
            <span><i className="legend-dot inflow" /> Entradas</span>
            <span><i className="legend-dot outflow" /> Saídas</span>
            <span className="flow-legend-note">Passe o mouse em qualquer mês para detalhes completos</span>
          </div>
        </article>
      </div>
    </section>
  );
}
