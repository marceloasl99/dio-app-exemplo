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
  category: string;
  accountId: string;
  currency: string;
  status: "all" | "confirmed" | "pending";
  search: string;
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

export interface AssistantReply {
  text: string;
  table?: Array<Record<string, string>>;
  totals?: CurrencyTotals[];
}
