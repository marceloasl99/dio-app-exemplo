export interface PlaidSandboxBalance {
  available: number | null;
  current: number | null;
  limit: number | null;
  isoCurrencyCode: string | null;
  unofficialCurrencyCode: string | null;
}

export interface PlaidSandboxAccount {
  accountId: string;
  name: string;
  officialName: string | null;
  type: string;
  subtype: string | null;
  mask: string | null;
  balances: PlaidSandboxBalance;
}

export interface PlaidSandboxTransaction {
  transactionId: string;
  accountId: string;
  date: string;
  name: string;
  merchantName: string | null;
  amount: number;
  pending: boolean;
  category: string | null;
  isoCurrencyCode: string | null;
  unofficialCurrencyCode: string | null;
}

export interface PlaidSandboxResponse {
  source: "Plaid Sandbox";
  periodStart: string;
  periodEnd: string;
  queriedAt: string;
  totalTransactions: number;
  accounts: PlaidSandboxAccount[];
  transactions: PlaidSandboxTransaction[];
}

export interface PlaidChatResponse {
  source: "Plaid Sandbox";
  periodStart: string;
  periodEnd: string;
  queriedAt: string;
  totalTransactions: number;
  text: string;
  table: Array<Record<string, string>>;
}
