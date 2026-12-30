export type Currency = "BRL" | "USD" | "EUR";
export type MovementType = "income" | "expense" | "internal_transfer" | "debt_payment";

export interface Account {
  id: string;
  name: string;
  type: string;
  subtype: string;
  currency: Currency;
  classification: "asset" | "liability";
  openingBalanceCents: number;
  balanceCents: number;
  availableBalanceCents: number | null;
  creditLimitCents: number | null;
  availableCreditCents: number | null;
  asOfDate: string;
}

export interface Transaction {
  id: string;
  date: string;
  accountId: string;
  description: string;
  amountCents: number;
  currency: Currency;
  category: string;
  movementType: MovementType;
  pending: boolean;
  pairGroup?: string;
}

export interface FinanceDataset {
  metadata: {
    title: string;
    source: string;
    periodStart: string;
    periodEnd: string;
    currencyConvention: string;
    transactionCount: number;
    pendingCount: number;
  };
  accounts: Account[];
  transactions: Transaction[];
}

export type DashboardPeriod = "all" | "current" | "last3" | "last12" | "year";

export interface FinanceFilters {
  month: string;
  period: DashboardPeriod;
  dateFrom: string;
  dateTo: string;
  category: string;
  accountId: string;
  currency: string;
  status: "all" | "confirmed" | "pending";
  search: string;
}

export interface ChatHighlight {
  label: string;
  value: string;
  tone?: "neutral" | "income" | "expense";
}

export interface CurrencyTotals {
  currency: Currency;
  inflowsCents: number;
  outflowsCents: number;
  expenseCents: number;
  internalTransferCents: number;
  debtPaymentCents: number;
  pendingInflowsCents: number;
  pendingOutflowsCents: number;
  confirmedCount: number;
  pendingCount: number;
}

export interface RagStep {
  id: string;
  title: string;
  status: "ok" | "guardrail";
  latencyMs: number;
  detail: string;
}

export interface RagCitation {
  docId: string;
  title: string;
  category: string;
  version: string;
  updatedAt: string;
  score: number;
  excerpt: string;
}

export interface RagAccountContext {
  periodLabel: string;
  accountCount: number;
  confirmedCount: number;
  pendingCount: number;
  byCurrency: Array<{
    currency: Currency;
    inflowsCents: number;
    outflowsCents: number;
    expenseCents: number;
    topCategories: Array<{ category: string; amountCents: number; count: number }>;
  }>;
}

export interface RagTrace {
  mode: "simulated" | "live";
  endpoint: string;
  modelLabel: string;
  totalLatencyMs: number;
  estimatedTokens: {
    prompt: number;
    context: number;
    completion: number;
  };
  steps: RagStep[];
  citations: RagCitation[];
  sampleRequest: Record<string, unknown>;
  sampleResponse: Record<string, unknown>;
}

export interface AssistantReply {
  text: string;
  table?: Array<Record<string, string>>;
  highlights?: ChatHighlight[];
  totals?: CurrencyTotals[];
  ragTrace?: RagTrace;
}
