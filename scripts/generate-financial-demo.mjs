import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const transactions = [];
const pendingMonths = new Set(["2025-03", "2025-09", "2026-10"]);

const baseTransactions = [
  { day: 5, accountId: "checking-brl", description: "Salário mensal", amountCents: -850000, currency: "BRL", category: "Renda", movementType: "income" },
  { day: 6, accountId: "checking-brl", description: "Aluguel residencial", amountCents: 190000, currency: "BRL", category: "Moradia", movementType: "expense" },
  { day: 7, accountId: "checking-brl", description: "Energia elétrica", amountCents: 18500, currency: "BRL", category: "Moradia", movementType: "expense" },
  { day: 8, accountId: "checking-brl", description: "Conta de água", amountCents: 6800, currency: "BRL", category: "Moradia", movementType: "expense" },
  { day: 9, accountId: "checking-brl", description: "Internet residencial", amountCents: 8990, currency: "BRL", category: "Serviços", movementType: "expense" },
  { day: 10, accountId: "checking-brl", description: "Mercado do Bairro", amountCents: 78000, currency: "BRL", category: "Alimentação", movementType: "expense" },
  { day: 11, accountId: "checking-brl", description: "Cartão transporte", amountCents: 13200, currency: "BRL", category: "Transporte", movementType: "expense" },
  { day: 13, accountId: "credit-brl", description: "Restaurante Sabor & Arte", amountCents: 14980, currency: "BRL", category: "Alimentação", movementType: "expense" },
  { day: 14, accountId: "checking-brl", description: "Farmácia Central", amountCents: 11500, currency: "BRL", category: "Saúde", movementType: "expense" },
  { day: 15, accountId: "credit-brl", description: "Loja Casa & Cia", amountCents: 42950, currency: "BRL", category: "Compras", movementType: "expense" },
  { day: 16, accountId: "credit-brl", description: "StreamFlix mensalidade", amountCents: 2790, currency: "BRL", category: "Assinaturas", movementType: "expense" },
  { day: 17, accountId: "checking-brl", description: "Transferência para Reserva", amountCents: 50000, currency: "BRL", category: "Transferência entre contas", movementType: "internal_transfer", pair: "savings-transfer" },
  { day: 17, accountId: "savings-brl", description: "Transferência recebida da Conta Corrente", amountCents: -50000, currency: "BRL", category: "Transferência entre contas", movementType: "internal_transfer", pair: "savings-transfer" },
  { day: 18, accountId: "savings-brl", description: "Rendimento da poupança", amountCents: -225, currency: "BRL", category: "Renda", movementType: "income" },
  { day: 20, accountId: "checking-brl", description: "Pagamento da fatura do cartão", amountCents: 60000, currency: "BRL", category: "Pagamento de dívida", movementType: "debt_payment", pair: "card-payment" },
  { day: 20, accountId: "credit-brl", description: "Pagamento recebido da fatura", amountCents: -60000, currency: "BRL", category: "Pagamento de dívida", movementType: "debt_payment", pair: "card-payment" },
  { day: 22, accountId: "checking-brl", description: "Parcela do empréstimo pessoal", amountCents: 45000, currency: "BRL", category: "Pagamento de dívida", movementType: "debt_payment", pair: "loan-payment" },
  { day: 22, accountId: "loan-brl", description: "Amortização do empréstimo", amountCents: -45000, currency: "BRL", category: "Pagamento de dívida", movementType: "debt_payment", pair: "loan-payment" }
];

for (let monthIndex = 0; monthIndex < 24; monthIndex += 1) {
  const month = String((monthIndex % 12) + 1).padStart(2, "0");
  const year = 2025 + Math.floor(monthIndex / 12);
  const monthKey = `${year}-${month}`;
  for (const [baseIndex, base] of baseTransactions.entries()) {
    const pending = baseIndex === 5 && pendingMonths.has(monthKey);
    transactions.push({
      id: `tx-${year}-${month}-${String(baseIndex + 1).padStart(3, "0")}`,
      date: `${year}-${month}-${String(base.day).padStart(2, "0")}`,
      accountId: base.accountId,
      description: base.description,
      amountCents: base.amountCents,
      currency: base.currency,
      category: base.category,
      movementType: base.movementType,
      pending,
      ...(base.pair ? { pairGroup: `${base.pair}-${year}-${month}` } : {})
    });
  }

  const extraDay = 24;
  const usdAmount = 2499 + (monthIndex % 4) * 200;
  transactions.push({
    id: `tx-${year}-${month}-019`,
    date: `${year}-${month}-${extraDay}`,
    accountId: "usd-checking",
    description: "CloudNote Pro",
    amountCents: usdAmount,
    currency: "USD",
    category: "Assinaturas",
    movementType: "expense",
    pending: false
  });
  transactions.push({
    id: `tx-${year}-${month}-020`,
    date: `${year}-${month}-26`,
    accountId: "eur-reserve",
    description: monthIndex % 3 === 0 ? "Transporte urbano" : "Café e mercado local",
    amountCents: monthIndex % 3 === 0 ? 3250 : 1890 + (monthIndex % 4) * 250,
    currency: "EUR",
    category: monthIndex % 3 === 0 ? "Transporte" : "Alimentação",
    movementType: "expense",
    pending: false
  });
}

for (let monthIndex = 0; monthIndex < 24; monthIndex += 1) {
  const month = String((monthIndex % 12) + 1).padStart(2, "0");
  const year = 2025 + Math.floor(monthIndex / 12);
  const index = monthIndex + 1;
  const descriptions = [
    ["checking-brl", "Padaria Ponto Quente", 6400 + index * 75, "BRL", "Alimentação", "expense"],
    ["checking-brl", "Recarga de celular", 4500 + index * 30, "BRL", "Serviços", "expense"],
    ["checking-brl", "Cinema Central", 5200 + index * 120, "BRL", "Lazer", "expense"],
    ["credit-brl", "Mercado Verde", 28900 + index * 230, "BRL", "Alimentação", "expense"],
    ["credit-brl", "Papelaria Horizonte", 7990 + index * 180, "BRL", "Compras", "expense"],
    ["usd-checking", "Compra digital internacional", 1599 + index * 110, "USD", "Compras", "expense"],
    ["eur-reserve", "Boulangerie du Centre", 1250 + index * 90, "EUR", "Alimentação", "expense"],
    ["checking-brl", "Reembolso de despesas", -(12000 + index * 500), "BRL", "Renda", "income"],
    ["checking-brl", "Consulta médica", 9500 + index * 250, "BRL", "Saúde", "expense"],
    ["credit-brl", "Mercado Verde", 28900 + index * 230, "BRL", "Alimentação", "expense"],
    ["usd-checking", "Compra digital internacional", 1999 + index * 110, "USD", "Compras", "expense"],
    ["eur-reserve", "Transporte urbano", 1800 + index * 95, "EUR", "Transporte", "expense"]
  ];
  const [accountId, description, amountCents, currency, category, movementType] = descriptions[monthIndex % 12];
  transactions.push({
    id: `tx-${year}-${month}-021`,
    date: `${year}-${month}-28`,
    accountId,
    description,
    amountCents,
    currency,
    category,
    movementType,
    pending: false,
  });
}

transactions.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));

const definitions = [
  { id: "checking-brl", name: "Conta Corrente", type: "depository", subtype: "checking", currency: "BRL", classification: "asset", openingBalanceCents: 600000 },
  { id: "savings-brl", name: "Reserva / Poupança", type: "depository", subtype: "savings", currency: "BRL", classification: "asset", openingBalanceCents: 400000 },
  { id: "usd-checking", name: "Conta em dólar", type: "depository", subtype: "checking", currency: "USD", classification: "asset", openingBalanceCents: 250000 },
  { id: "eur-reserve", name: "Conta em euro", type: "depository", subtype: "savings", currency: "EUR", classification: "asset", openingBalanceCents: 80000, availableBalanceCents: null },
  { id: "credit-brl", name: "Cartão de crédito", type: "credit", subtype: "credit card", currency: "BRL", classification: "liability", openingBalanceCents: 220000, creditLimitCents: 1500000 },
  { id: "loan-brl", name: "Empréstimo pessoal", type: "loan", subtype: "personal loan", currency: "BRL", classification: "liability", openingBalanceCents: 1600000, availableBalanceCents: null }
];

const accounts = definitions.map((definition) => {
  const confirmed = transactions.filter((transaction) =>
    transaction.accountId === definition.id && !transaction.pending
  );
  const net = confirmed.reduce((sum, transaction) => sum + transaction.amountCents, 0);
  const balanceCents = definition.classification === "asset"
    ? definition.openingBalanceCents - net
    : definition.openingBalanceCents + net;
  const pendingOutflows = transactions
    .filter((transaction) => transaction.accountId === definition.id && transaction.pending && transaction.amountCents > 0)
    .reduce((sum, transaction) => sum + transaction.amountCents, 0);
  const availableBalanceCents = Object.hasOwn(definition, "availableBalanceCents")
    ? definition.availableBalanceCents
    : definition.classification === "liability"
      ? null
      : balanceCents - pendingOutflows;

  return {
    id: definition.id,
    name: definition.name,
    type: definition.type,
    subtype: definition.subtype,
    currency: definition.currency,
    classification: definition.classification,
    openingBalanceCents: definition.openingBalanceCents,
    balanceCents,
    availableBalanceCents,
    creditLimitCents: definition.creditLimitCents ?? null,
    availableCreditCents: definition.creditLimitCents == null ? null : definition.creditLimitCents - balanceCents,
    asOfDate: "2026-12-31"
  };
});

const data = {
  metadata: {
    title: "MatriX Bank - amostra fictícia para o desafio DIO",
    source: "Dados locais sintéticos; não são resposta de API bancária.",
    periodStart: "2025-01-01",
    periodEnd: "2026-12-31",
    currencyConvention: "Plaid: amountCents positivo representa saída; negativo representa entrada.",
    transactionCount: transactions.length,
    pendingCount: transactions.filter((transaction) => transaction.pending).length
  },
  accounts,
  transactions
};

const target = resolve(root, "src/data/financial-demo.json");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, `${JSON.stringify(data, null, 2)}\n`, "utf8");
console.log(`Generated ${transactions.length} fictional transactions across 24 months.`);
