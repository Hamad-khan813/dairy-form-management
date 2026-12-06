import { describe, expect, it } from "vitest";
import { amountMinorFromGrams, customerBalance, lookupRate, supplierBalance } from "@/lib/domain";

describe("dairy ledger domain", () => {
  it("calculates the PRD's 1.5 kg × 220 PKR example", () => {
    expect(amountMinorFromGrams(1500, 22000)).toBe(33000);
    expect(amountMinorFromGrams(2250, 22000)).toBe(49500);
  });

  it("keeps rates effective from their date onward", () => {
    const rates = [{ effectiveFrom: new Date("2026-01-01T00:00:00Z"), rateMinorPerKg: 22000 }, { effectiveFrom: new Date("2026-02-01T00:00:00Z"), rateMinorPerKg: 24000 }];
    expect(lookupRate(rates, new Date("2026-01-31T00:00:00Z"))?.rateMinorPerKg).toBe(22000);
    expect(lookupRate(rates, new Date("2026-02-01T00:00:00Z"))?.rateMinorPerKg).toBe(24000);
  });

  it("supports rounding modes", () => {
    expect(amountMinorFromGrams(1, 1500, "NEAREST")).toBe(2);
    expect(amountMinorFromGrams(1, 1500, "FLOOR")).toBe(1);
    expect(amountMinorFromGrams(1, 1500, "CEILING")).toBe(2);
    expect(() => amountMinorFromGrams(-1, 1500)).toThrow();
  });

  it("applies partial payments and carries overpayments as advances", () => {
    expect(customerBalance(0, [{ amountMinor: 33000, paidNowMinor: 0 }], [{ amountMinor: 10000 }])).toBe(23000);
    expect(customerBalance(0, [{ amountMinor: 33000, paidNowMinor: 0 }], [{ amountMinor: 40000 }])).toBe(-7000);
  });

  it("reconciles supplier purchases, payments and deductions", () => {
    expect(supplierBalance(5000, [{ amountMinor: 20000 }], [{ amountMinor: 3000, type: "PAYMENT" }, { amountMinor: 2000, type: "DEDUCTION" }])).toBe(20000);
  });
});
