export type Rounding = "NEAREST" | "FLOOR" | "CEILING";

export function amountMinorFromGrams(qtyGrams: number, rateMinorPerKg: number, rule: Rounding = "NEAREST"): number {
  if (!Number.isSafeInteger(qtyGrams) || qtyGrams < 0) throw new Error("Quantity must be non-negative grams");
  if (!Number.isSafeInteger(rateMinorPerKg) || rateMinorPerKg < 0) throw new Error("Rate must be non-negative integer minor units");
  const numerator = qtyGrams * rateMinorPerKg;
  if (!Number.isSafeInteger(numerator)) throw new Error("Amount is outside the supported range");
  if (rule === "FLOOR") return Math.floor(numerator / 1000);
  if (rule === "CEILING") return Math.ceil(numerator / 1000);
  return Math.floor((numerator + 500) / 1000);
}

export function lookupRate<T extends { effectiveFrom: Date; rateMinorPerKg: number }>(rates: T[], onDate: Date): T | undefined {
  return rates.filter((rate) => rate.effectiveFrom <= onDate).sort((a, b) => b.effectiveFrom.getTime() - a.effectiveFrom.getTime())[0];
}

export function customerBalance(opening: number, sales: { amountMinor: number; paidNowMinor: number }[], payments: { amountMinor: number }[]): number {
  return opening + sales.reduce((sum, sale) => sum + sale.amountMinor - sale.paidNowMinor, 0) - payments.reduce((sum, payment) => sum + payment.amountMinor, 0);
}

export function supplierBalance(opening: number, purchases: { amountMinor: number }[], payments: { amountMinor: number; type: "PAYMENT" | "ADVANCE" | "DEDUCTION" }[]): number {
  return opening + purchases.reduce((sum, purchase) => sum + purchase.amountMinor, 0) - payments.reduce((sum, payment) => sum + payment.amountMinor, 0);
}
