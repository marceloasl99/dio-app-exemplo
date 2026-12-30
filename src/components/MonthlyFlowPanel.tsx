import { useEffect, useId, useMemo, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { transactionsByMonth } from "../lib/finance/calculations";
import { formatMoney, monthName } from "../lib/finance/formatting";
import type { Currency, FinanceDataset, FinanceFilters } from "../lib/finance/types";

interface MonthlyFlowPanelProps {
  dataset: FinanceDataset;
  filters: FinanceFilters;
  setFilters: Dispatch<SetStateAction<FinanceFilters>>;
  onOpenMonth: (month: string) => void;
}

const CURRENCIES: Currency[] = ["BRL", "USD", "EUR"];
const CHART_HEIGHT = 178;
const DEFAULT_LINE_W = 1100;
const LINE_H = 260;
const LINE_PAD_LEFT = 66;
const LINE_PAD_RIGHT = 18;
const LINE_PAD_TOP = 18;
const LINE_PAD_BOTTOM = 34;

type ChartType = "bars" | "lines";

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

function signedPct(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded >= 0 ? "+" : ""}${rounded.toFixed(1).replace(".", ",")}%`;
}

export default function MonthlyFlowPanel({ dataset, filters, setFilters, onOpenMonth }: MonthlyFlowPanelProps) {
  const rawId = useId();
  const gradientPrefix = `mf-${rawId.replace(/:/g, "")}`;
  const currency = (filters.currency === "all" ? "BRL" : filters.currency) as Currency;
  const monthly = useMemo(
    () => transactionsByMonth(dataset.transactions, currency),
    [dataset.transactions, currency]
  );
  const years = useMemo(
    () => [...new Set(monthly.map((month) => month.month.slice(0, 4)))],
    [monthly]
  );
  const [selectedYear, setSelectedYear] = useState(() => years.at(-1) ?? "");
  const [chartType, setChartType] = useState<ChartType>("lines");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(DEFAULT_LINE_W);

  useEffect(() => {
    const element = stageRef.current;
    if (!element) return;
    const measure = () => {
      const next = Math.round(element.getBoundingClientRect().width);
      if (next > 0) setStageWidth(next);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const width = Math.round(entries[0]?.contentRect.width ?? 0);
      if (width > 0) setStageWidth(width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [chartType]);

  const svgWidth = Math.max(320, stageWidth);
  const year = years.includes(selectedYear) ? selectedYear : years.at(-1) ?? "";
  const months = monthly.filter((month) => month.month.startsWith(`${year}-`));

  const totals = months.reduce(
    (sum, month) => ({
      inflows: sum.inflows + month.inflowsCents,
      outflows: sum.outflows + month.outflowsCents,
      expenses: sum.expenses + month.expenseCents,
      count: sum.count + month.count
    }),
    { inflows: 0, outflows: 0, expenses: 0, count: 0 }
  );
  const netYear = totals.inflows - totals.outflows;
  const yearSavingsPct = totals.inflows > 0 ? (netYear / totals.inflows) * 100 : null;
  const peak = months.reduce(
    (best, month) => (month.outflowsCents > (best?.outflowsCents ?? -1) ? month : best),
    months[0]
  );
  const maxValue = Math.max(...months.flatMap((month) => [month.inflowsCents, month.outflowsCents]), 1);
  const barHeight = (cents: number) => Math.max(cents > 0 ? 4 : 2, (cents / maxValue) * CHART_HEIGHT);

  const plotLeft = LINE_PAD_LEFT;
  const plotRight = svgWidth - LINE_PAD_RIGHT;
  const plotWidth = Math.max(120, plotRight - plotLeft);
  const plotTop = LINE_PAD_TOP;
  const plotBottom = LINE_H - LINE_PAD_BOTTOM;
  const slotWidth = months.length ? plotWidth / months.length : plotWidth;

  const linePoints = (pick: (month: (typeof months)[number]) => number) =>
    months.map((month, index) => {
      const x = plotLeft + (index + 0.5) * slotWidth;
      const y = plotTop + (1 - pick(month) / maxValue) * (plotBottom - plotTop);
      return { x, y, month };
    });
  const inflowPoints = linePoints((month) => month.inflowsCents);
  const outflowPoints = linePoints((month) => month.outflowsCents);
  const toPath = (points: Array<{ x: number; y: number }>) =>
    points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(" ");
  const inflowArea = inflowPoints.length
    ? `${toPath(inflowPoints)} L${inflowPoints.at(-1)!.x.toFixed(1)},${plotBottom} L${inflowPoints[0].x.toFixed(1)},${plotBottom} Z`
    : "";
  const outflowArea = outflowPoints.length
    ? `${toPath(outflowPoints)} L${outflowPoints.at(-1)!.x.toFixed(1)},${plotBottom} L${outflowPoints[0].x.toFixed(1)},${plotBottom} Z`
    : "";

  const hoveredMonth = hoveredIndex !== null ? months[hoveredIndex] : null;
  const prevMonth = hoveredMonth
    ? monthly[monthly.findIndex((item) => item.month === hoveredMonth.month) - 1] ?? null
    : null;
  const hoveredNet = hoveredMonth ? hoveredMonth.inflowsCents - hoveredMonth.outflowsCents : 0;
  const hoveredSavings = hoveredMonth && hoveredMonth.inflowsCents > 0
    ? (hoveredNet / hoveredMonth.inflowsCents) * 100
    : null;
  const hoveredMomOutflows = hoveredMonth && prevMonth && prevMonth.outflowsCents > 0
    ? ((hoveredMonth.outflowsCents - prevMonth.outflowsCents) / prevMonth.outflowsCents) * 100
    : null;

  const tooltipLeftPct = hoveredIndex !== null && months.length > 0
    ? chartType === "lines"
      ? Math.min(Math.max(((inflowPoints[hoveredIndex]?.x ?? svgWidth / 2) / svgWidth) * 100, 15), 85)
      : Math.min(Math.max(((hoveredIndex + 0.5) / months.length) * 100, 15), 85)
    : 50;

  function changeCurrency(value: string) {
    setFilters((current) => ({ ...current, currency: value }));
    setHoveredIndex(null);
  }

  function renderTooltip() {
    if (!hoveredMonth) return null;
    return (
      <div
        className="chart-floating-tip"
        role="tooltip"
        style={{ left: `${tooltipLeftPct}%` }}
      >
        <div className="tip-head">
          <strong>{monthName(hoveredMonth.month)}</strong>
          <span>{hoveredMonth.count} reg.</span>
        </div>
        <div className="tip-row">
          <span>Entradas</span>
          <strong className="tip-income">+{formatMoney(hoveredMonth.inflowsCents, currency)}</strong>
        </div>
        <div className="tip-row">
          <span>Saídas totais</span>
          <strong className="tip-expense">−{formatMoney(hoveredMonth.outflowsCents, currency)}</strong>
        </div>
        <div className="tip-row">
          <span>Consumo efetivo</span>
          <strong>{formatMoney(hoveredMonth.expenseCents, currency)}</strong>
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
        {hoveredMomOutflows !== null && (
          <div className="tip-row">
            <span>Saídas vs mês ant.</span>
            <strong className={hoveredMomOutflows <= 0 ? "tip-income" : "tip-expense"}>
              {signedPct(hoveredMomOutflows)}
            </strong>
          </div>
        )}
        <p className="tip-hint">Clique no mês para abrir o extrato filtrado</p>
      </div>
    );
  }

  return (
    <section className="flow-panel" aria-label="Fluxo de caixa mensal">
      <div className="flow-panel-heading">
        <div>
          <p className="eyebrow">FLUXO DE CAIXA</p>
          <h2>Entradas e saídas por mês</h2>
          <p>Valores confirmados em {currency}; pendências ficam fora dos totais. Passe o mouse ou clique em um mês para abrir o extrato.</p>
        </div>
        <div className="flow-panel-controls">
          <div className="year-tabs" role="group" aria-label="Ano do gráfico">
            {years.map((item) => (
              <button
                aria-pressed={item === year}
                className={item === year ? "year-tab active" : "year-tab"}
                key={item}
                onClick={() => { setSelectedYear(item); setHoveredIndex(null); }}
                type="button"
              >
                {item}
              </button>
            ))}
          </div>
          <select
            aria-label="Moeda do gráfico de fluxo"
            className="flow-currency-select"
            onChange={(event) => changeCurrency(event.target.value)}
            value={filters.currency}
          >
            <option value="all">Moeda: principal ({currency})</option>
            {CURRENCIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
          <div className="chart-type-toggle" role="group" aria-label="Tipo de gráfico">
            <button
              aria-pressed={chartType === "lines"}
              className={chartType === "lines" ? "chart-type-btn active" : "chart-type-btn"}
              onClick={() => { setChartType("lines"); setHoveredIndex(null); }}
              type="button"
            >
              Linhas
            </button>
            <button
              aria-pressed={chartType === "bars"}
              className={chartType === "bars" ? "chart-type-btn active" : "chart-type-btn"}
              onClick={() => { setChartType("bars"); setHoveredIndex(null); }}
              type="button"
            >
              Barras
            </button>
          </div>
        </div>
      </div>

      <div className="flow-stats">
        <article className="flow-stat">
          <span>Entradas em {year}</span>
          <strong className="flow-stat-income">+{formatMoney(totals.inflows, currency)}</strong>
          <small>Média {formatMoney(Math.round(totals.inflows / Math.max(months.length, 1)), currency)}/mês</small>
        </article>
        <article className="flow-stat">
          <span>Saídas em {year}</span>
          <strong className="flow-stat-expense">−{formatMoney(totals.outflows, currency)}</strong>
          <small>Consumo {formatMoney(totals.expenses, currency)}</small>
        </article>
        <article className="flow-stat">
          <span>Saldo do ano</span>
          <strong className={netYear >= 0 ? "flow-stat-income" : "flow-stat-expense"}>
            {netYear >= 0 ? "+" : "−"}{formatMoney(Math.abs(netYear), currency)}
          </strong>
          <small>
            {yearSavingsPct !== null ? `Taxa de economia: ${signedPct(yearSavingsPct)}` : "Sem entradas no ano"}
          </small>
        </article>
        <article className="flow-stat">
          <span>Maior gasto</span>
          <strong>{peak ? `${shortMonth(peak.month)} · ${formatMoney(peak.outflowsCents, currency)}` : "—"}</strong>
          <small>{totals.count} registros confirmados</small>
        </article>
      </div>

      {chartType === "lines" ? (
        <div
          className="flow-chart-stage"
          onMouseLeave={() => setHoveredIndex(null)}
          ref={stageRef}
        >
          <svg
            aria-label={`Gráfico de linhas de entradas e saídas por mês em ${currency}`}
            className="flow-linechart"
            height={LINE_H}
            role="img"
            viewBox={`0 0 ${svgWidth} ${LINE_H}`}
            width="100%"
          >
            <defs>
              <linearGradient id={`${gradientPrefix}-in`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--income)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--income)" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id={`${gradientPrefix}-out`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--expense)" stopOpacity="0.14" />
                <stop offset="100%" stopColor="var(--expense)" stopOpacity="0.0" />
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
            {inflowArea && <path d={inflowArea} fill={`url(#${gradientPrefix}-in)`} />}
            {outflowArea && <path d={outflowArea} fill={`url(#${gradientPrefix}-out)`} />}
            <path className="flow-line inflow" d={toPath(inflowPoints)} />
            <path className="flow-line outflow" d={toPath(outflowPoints)} />
            {hoveredIndex !== null && inflowPoints[hoveredIndex] && (
              <line
                className="insight-hover-line"
                x1={inflowPoints[hoveredIndex].x}
                x2={inflowPoints[hoveredIndex].x}
                y1={plotTop}
                y2={plotBottom}
              />
            )}
            {inflowPoints.map((point, index) => (
              <g key={`in-${point.month.month}`}>
                {hoveredIndex === index && (
                  <circle className="flow-dot-halo inflow" cx={point.x} cy={point.y} r="7.5" />
                )}
                <circle
                  className="flow-dot inflow"
                  cx={point.x}
                  cy={point.y}
                  r={hoveredIndex === index ? 4.8 : 3.2}
                />
              </g>
            ))}
            {outflowPoints.map((point, index) => (
              <g key={`out-${point.month.month}`}>
                {hoveredIndex === index && (
                  <circle className="flow-dot-halo outflow" cx={point.x} cy={point.y} r="7.5" />
                )}
                <circle
                  className="flow-dot outflow"
                  cx={point.x}
                  cy={point.y}
                  r={hoveredIndex === index ? 4.8 : 3.2}
                />
              </g>
            ))}
            {inflowPoints.map((point, index) => (
              <text
                className={hoveredIndex === index || filters.month === point.month.month ? "flow-axis-label active" : "flow-axis-label"}
                key={`l-${index}`}
                textAnchor="middle"
                x={point.x}
                y={LINE_H - 9}
              >
                {shortMonth(point.month.month)}
              </text>
            ))}
            {months.map((month, index) => (
              <rect
                aria-label={`${monthName(month.month)}: entradas ${formatMoney(month.inflowsCents, currency)}, saídas ${formatMoney(month.outflowsCents, currency)}`}
                className="flow-hit-band"
                height={plotBottom - plotTop + 18}
                key={`hit-${month.month}`}
                onBlur={() => setHoveredIndex((current) => (current === index ? null : current))}
                onClick={() => onOpenMonth(month.month)}
                onFocus={() => setHoveredIndex(index)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onOpenMonth(month.month);
                  }
                }}
                onMouseEnter={() => setHoveredIndex(index)}
                role="button"
                tabIndex={0}
                width={slotWidth}
                x={plotLeft + index * slotWidth}
                y={plotTop - 4}
              />
            ))}
          </svg>
          {renderTooltip()}
        </div>
      ) : (
        <div
          className="flow-chart-stage"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          <div className="flow-chart-grid-bg" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div className="flow-chart" role="group" aria-label={`Entradas e saídas por mês em ${currency}`}>
            {months.map((month, index) => {
              const isActive = filters.month === month.month;
              const isHovered = hoveredIndex === index;
              return (
                <button
                  aria-label={`${monthName(month.month)}: entradas ${formatMoney(month.inflowsCents, currency)}, saídas ${formatMoney(month.outflowsCents, currency)}`}
                  aria-pressed={isActive}
                  className={`flow-col${isActive ? " active" : ""}${isHovered ? " hovered" : ""}`}
                  key={month.month}
                  onBlur={() => setHoveredIndex((current) => (current === index ? null : current))}
                  onClick={() => onOpenMonth(month.month)}
                  onFocus={() => setHoveredIndex(index)}
                  onMouseEnter={() => setHoveredIndex(index)}
                  type="button"
                >
                  <span className="flow-bars">
                    <span className="flow-bar inflow" style={{ height: `${barHeight(month.inflowsCents)}px` }} />
                    <span className="flow-bar outflow" style={{ height: `${barHeight(month.outflowsCents)}px` }} />
                  </span>
                  <small>{shortMonth(month.month)}</small>
                </button>
              );
            })}
          </div>
          {renderTooltip()}
        </div>
      )}

      <div className="flow-legend">
        <span><i className="legend-dot inflow" /> Entradas</span>
        <span><i className="legend-dot outflow" /> Saídas</span>
        <span className="flow-legend-note">{totals.count} registros confirmados em {year} · clique para filtrar o extrato</span>
      </div>
    </section>
  );
}
