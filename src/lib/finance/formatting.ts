import type { Currency } from "./types";

const currencyCodes: Record<Currency, string> = {
  BRL: "BRL",
  USD: "USD",
  EUR: "EUR"
};

export function formatMoney(amountCents: number, currency: Currency): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: currencyCodes[currency],
    currencyDisplay: "symbol"
  }).format(amountCents / 100);
}

export function formatDate(isoDate: string, options: Intl.DateTimeFormatOptions = {}): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options
  }).format(new Date(year, month - 1, day));
}

export function monthName(month: string): string {
  if (month === "all") return "janeiro a dezembro de 2026";
  const [year, monthNumber] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" })
    .format(new Date(year, monthNumber - 1, 1));
}

export function displayMissing(value: number | null): string {
  return value === null ? "Não informado" : String(value);
}
