import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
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
const CHART_HEIGHT = 170;
const LINE_W = 720;
const LINE_H = 210;
const LINE_PAD_TOP = 12;
const LINE_PAD_BOTTOM = 30;

type ChartType = "bars" | "lines";

function shortMonth(month: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "short" })
    .format(new Date(year, monthNumber - 1, 1));
}

export default function MonthlyFlowPanel({ dataset, filters, setFilters, onOpenMonth }: MonthlyFlowPanelProps) {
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
  const year = years.includes(selectedYear) ? selectedYear : years.at(-1) ?? "";
  const months = monthly.filter((month) => month.month.startsWith(`${year}-`));

  const totals = months.reduce(
    (sum, month) => ({
      inflows: sum.inflows + month.inflowsCents,
      outflows: sum.outflows + month.outflowsCents,
      count: sum.count + month.count
    }),
    { inflows: 0, outflows: 0, count: 0 }
  );
  const peak = months.reduce(
    (best, month) => (month.outflowsCents > (best?.outflowsCents ?? -1) ? month : best),
    months[0]
  );
  const maxValue = Math.max(...months.flatMap((month) => [month.inflowsCents, month.outflowsCents]), 1);
  const barHeight = (cents: number) => Math.max(cents > 0 ? 4 : 2, (cents / maxValue) * CHART_HEIGHT);

  const plotTop = LINE_PAD_TOP;
  const plotBottom = LINE_H - LINE_PAD_BOTTOM;
  const plotWidth = LINE_W;
  const linePoints = (pick: (month: (typeof months)[number]) => number) =>
    months.map((month, index) => {
      const x = ((index + 0.5) / months.length) * plotWidth;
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

  function changeCurrency(value: string) {
    setFilters((current) => ({ ...current, currency: value }));
  }

  return (
    <section className="flow-panel" aria-label="Fluxo de caixa mensal">
      <div className="flow-panel-heading">
        <div>
          <p className="eyebrow">FLUXO DE CAIXA</p>
          <h2>Entradas e saídas por mês</h2>
          <p>Valores confirmados em {currency}; pendências ficam fora dos totais. Clique em um mês para abrir o extrato.</p>
        </div>
        <div className="flow-panel-controls">
          <div className="year-tabs" role="group" aria-label="Ano do gráfico">
            {years.map((item) => (
              <button
                aria-pressed={item === year}
                className={item === year ? "year-tab active" : "year-tab"}
                key={item}
                onClick={() => setSelectedYear(item)}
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
              onClick={() => setChartType("lines")}
              type="button"
            >
              Linhas
            </button>
            <button
              aria-pressed={chartType === "bars"}
              className={chartType === "bars" ? "chart-type-btn active" : "chart-type-btn"}
              onClick={() => setChartType("bars")}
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
        </article>
        <article className="flow-stat">
          <span>Saídas em {year}</span>
          <strong className="flow-stat-expense">−{formatMoney(totals.outflows, currency)}</strong>
        </article>
        <article className="flow-stat">
          <span>Saldo do ano</span>
          <strong className={totals.inflows - totals.outflows >= 0 ? "flow-stat-income" : "flow-stat-expense"}>
            {totals.inflows - totals.outflows >= 0 ? "+" : "−"}{formatMoney(Math.abs(totals.inflows - totals.outflows), currency)}
          </strong>
        </article>
        <article className="flow-stat">
          <span>Maior gasto</span>
          <strong>{peak ? `${shortMonth(peak.month)} · ${formatMoney(peak.outflowsCents, currency)}` : "—"}</strong>
        </article>
      </div>

      {chartType === "lines" ? (
        <svg
          aria-label={`Gráfico de linhas de entradas e saídas por mês em ${currency}`}
          className="flow-linechart"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          viewBox={`0 0 ${LINE_W} ${LINE_H}`}
        >
          {[0.25, 0.5, 0.75].map((ratio) => {
            const y = plotTop + (1 - ratio) * (plotBottom - plotTop);
            return <line className="flow-gridline" key={ratio} x1="0" x2={LINE_W} y1={y} y2={y} />;
          })}
          {inflowArea && <path className="flow-area inflow" d={inflowArea} />}
          <path className="flow-line inflow" d={toPath(inflowPoints)} />
          <path className="flow-line outflow" d={toPath(outflowPoints)} />
          {inflowPoints.map((point) => (
            <circle className="flow-dot inflow" cx={point.x} cy={point.y} key={`i-${point.month.month}`} r="3.4" />
          ))}
          {outflowPoints.map((point) => (
            <circle className="flow-dot outflow" cx={point.x} cy={point.y} key={`o-${point.month.month}`} r="3.4" />
          ))}
          {inflowPoints.map((point, index) => (
            <text className="flow-axis-label" key={`l-${index}`} textAnchor="middle" x={point.x} y={LINE_H - 8}>
              {shortMonth(point.month.month)}
            </text>
          ))}
        </svg>
      ) : (
        <div className="flow-chart" role="group" aria-label={`Entradas e saídas por mês em ${currency}`}>
          {months.map((month) => {
            const isActive = filters.month === month.month;
            return (
              <button
                aria-label={`${monthName(month.month)}: entradas ${formatMoney(month.inflowsCents, currency)}, saídas ${formatMoney(month.outflowsCents, currency)}`}
                aria-pressed={isActive}
                className={isActive ? "flow-col active" : "flow-col"}
                key={month.month}
                onClick={() => onOpenMonth(month.month)}
                title={`${monthName(month.month)} — entradas +${formatMoney(month.inflowsCents, currency)} · saídas −${formatMoney(month.outflowsCents, currency)} · ${month.count} registros`}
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
      )}

      <div className="flow-legend">
        <span><i className="legend-dot inflow" /> Entradas</span>
        <span><i className="legend-dot outflow" /> Saídas</span>
        <span className="flow-legend-note">{totals.count} registros confirmados em {year}</span>
      </div>
    </section>
  );
}
