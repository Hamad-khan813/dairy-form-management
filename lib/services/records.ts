import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { amountMinorFromGrams, lookupRate } from "@/lib/domain";
import { getSettings } from "@/lib/services/settings";
import { audit } from "@/lib/services/audit";

const startOfDay = (value: string) => new Date(`${value}T00:00:00.000Z`);
const toGrams = (kg: number) => Math.round(kg * 1000);
const toMinor = (wholeCurrency: number) => wholeCurrency * 100;
const businessToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: process.env.APP_TIMEZONE ?? "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());

export async function getDailySheet(date: string) {
  const onDate = startOfDay(date);
  const customers = await prisma.customer.findMany({ where: { status: "ACTIVE", isDeleted: false }, include: { rates: { where: { isDeleted: false, effectiveFrom: { lte: onDate } } } }, orderBy: { name: "asc" } });
  const [sales, payments] = await Promise.all([prisma.sale.findMany({ where: { date: onDate, isDeleted: false } }), prisma.customerPayment.findMany({ where: { date: onDate, isDeleted: false } })]);
  const byCustomer = new Map(sales.filter((s) => s.customerId).map((s) => [s.customerId!, s]));
  const paidByCustomer = new Map<string, number>();
  for (const payment of payments) paidByCustomer.set(payment.customerId, (paidByCustomer.get(payment.customerId) ?? 0) + payment.amountMinor);
  const settings = await getSettings();
  return customers.map((c) => {
    const sale = byCustomer.get(c.id);
    const rate = lookupRate(c.rates, onDate)?.rateMinorPerKg ?? toMinor(settings.standardSellRate);
    const grams = sale?.qtyGrams ?? c.defaultQtyGrams;
    const amount = sale?.amountMinor ?? amountMinorFromGrams(grams, rate, settings.rounding);
    const paidNowMinor = (sale?.paidNowMinor ?? 0) + (paidByCustomer.get(c.id) ?? 0);
    return { customerId: c.id, name: c.name, cycle: c.cycle, qtyGrams: grams, rateMinorPerKg: sale?.rateMinorPerKg ?? rate, amountMinor: amount, paidNowMinor, noMilk: sale?.qtyGrams === 0, saved: Boolean(sale), saleId: sale?.id };
  });
}

export async function confirmSales(userId: string, date: string, rows: { customerId: string; kg: number; noMilk: boolean }[]) {
  const onDate = startOfDay(date);
  const settings = await getSettings();
  const results = [];
  for (const row of rows) {
    const customer = await prisma.customer.findUnique({ where: { id: row.customerId }, include: { rates: { where: { isDeleted: false, effectiveFrom: { lte: onDate } } } } });
    if (!customer || customer.isDeleted || customer.status !== "ACTIVE") continue;
    const grams = row.noMilk ? 0 : toGrams(row.kg);
    if (grams < 0) throw new Error("Negative quantities are not allowed");
    const rate = lookupRate(customer.rates, onDate)?.rateMinorPerKg ?? toMinor(settings.standardSellRate);
    const amountMinor = amountMinorFromGrams(grams, rate, settings.rounding);
    const existing = await prisma.sale.findFirst({ where: { date: onDate, customerId: customer.id, isDeleted: false } });
    const payments = await prisma.customerPayment.findMany({ where: { customerId: customer.id, date: onDate, isDeleted: false } });
    const paidOnDay = payments.reduce((sum, payment) => sum + payment.amountMinor, 0);
    const data = { date: onDate, customerId: customer.id, qtyGrams: grams, rateMinorPerKg: rate, amountMinor, unpaidDaily: customer.cycle === "DAILY" && amountMinor > paidOnDay + (existing?.paidNowMinor ?? 0), createdById: userId };
    if (existing) {
      const changed = await prisma.sale.update({ where: { id: existing.id }, data: { ...data, createdById: existing.createdById } });
      await audit(userId, "sales", existing.id, "UPDATE", existing, changed);
      results.push(changed);
    } else {
      const created = await prisma.sale.create({ data });
      await audit(userId, "sales", created.id, "CREATE", null, created);
      results.push(created);
    }
  }
  return results;
}

export async function createWalkIn(userId: string, input: { date: string; kg: number; rate: number; paidNow: number; note?: string }) {
  if (input.date > businessToday()) throw new Error("Sales cannot be dated in the future");
  const grams = toGrams(input.kg);
  const settings = await getSettings();
  const rateMinor = toMinor(input.rate);
  const amountMinor = amountMinorFromGrams(grams, rateMinor, settings.rounding);
  if (toMinor(input.paidNow) > amountMinor) throw new Error("Paid amount cannot exceed the sale amount");
  const created = await prisma.sale.create({ data: { date: startOfDay(input.date), qtyGrams: grams, rateMinorPerKg: rateMinor, amountMinor, paidNowMinor: toMinor(input.paidNow), note: input.note, createdById: userId } });
  await audit(userId, "sales", created.id, "CREATE", null, created);
  return created;
}

export async function recordCustomerSale(userId: string, input: { customerId: string; date: string; kg: number }) {
  if (input.date > businessToday()) throw new Error("Sales cannot be dated in the future");
  const date = startOfDay(input.date);
  const customer = await prisma.customer.findUnique({ where: { id: input.customerId }, include: { rates: { where: { isDeleted: false, effectiveFrom: { lte: date } } } } });
  if (!customer || customer.isDeleted) throw new Error("Customer not found");
  const existing = await prisma.sale.findFirst({ where: { customerId: customer.id, date, isDeleted: false } });
  const settings = await getSettings();
  const grams = toGrams(input.kg);
  const rate = lookupRate(customer.rates, date)?.rateMinorPerKg ?? toMinor(settings.standardSellRate);
  const amountMinor = amountMinorFromGrams(grams, rate, settings.rounding);
  const payments = await prisma.customerPayment.findMany({ where: { customerId: customer.id, date, isDeleted: false } });
  const paidNowMinor = existing?.paidNowMinor ?? 0;
  const data = { date, customerId: customer.id, qtyGrams: grams, rateMinorPerKg: rate, amountMinor, paidNowMinor, unpaidDaily: customer.cycle === "DAILY" && amountMinor > paidNowMinor + payments.reduce((sum, payment) => sum + payment.amountMinor, 0), createdById: userId };
  if (existing) {
    const updated = await prisma.sale.update({ where: { id: existing.id }, data: { ...data, createdById: existing.createdById } });
    await audit(userId, "sales", existing.id, "UPDATE", existing, updated);
    return updated;
  }
  const created = await prisma.sale.create({ data });
  await audit(userId, "sales", created.id, "CREATE", null, created);
  return created;
}

export async function createCustomerPayment(userId: string, customerId: string, input: { date: string; amount: number; method: "CASH" | "BANK_TRANSFER" | "MOBILE_WALLET"; note?: string }) {
  if (input.date > businessToday()) throw new Error("Payments cannot be dated in the future");
  const created = await prisma.customerPayment.create({ data: { customerId, date: startOfDay(input.date), amountMinor: toMinor(input.amount), method: input.method, note: input.note, createdById: userId } });
  await audit(userId, "customer_payments", created.id, "CREATE", null, created);
  return created;
}

export async function createSupplierPayment(userId: string, supplierId: string, input: { date: string; amount: number; method: "CASH" | "BANK_TRANSFER" | "MOBILE_WALLET"; note?: string; type?: "PAYMENT" | "ADVANCE" | "DEDUCTION" }) {
  if (input.date > businessToday()) throw new Error("Payments cannot be dated in the future");
  const created = await prisma.supplierPayment.create({ data: { supplierId, date: startOfDay(input.date), amountMinor: toMinor(input.amount), method: input.method, type: input.type ?? "PAYMENT", note: input.note, createdById: userId } });
  await audit(userId, "supplier_payments", created.id, "CREATE", null, created);
  return created;
}

export async function saveSupplier(userId: string, input: { id?: string; name: string; phone: string; location: string; notes: string; paymentTerms: "DAILY" | "WEEKLY" | "MONTHLY"; rate: number; openingBalance: number }) {
  const { rate, ...fields } = input;
  const supplierData = { name: fields.name, phone: fields.phone || null, location: fields.location || null, notes: fields.notes || null, paymentTerms: fields.paymentTerms, openingBalanceMinor: fields.openingBalance * 100 };
  if (fields.id) {
    const old = await prisma.supplier.findUniqueOrThrow({ where: { id: fields.id } });
    const updated = await prisma.supplier.update({ where: { id: fields.id }, data: supplierData });
    await audit(userId, "suppliers", updated.id, "UPDATE", old, updated);
    return updated;
  }
  const created = await prisma.supplier.create({ data: { ...supplierData, createdById: userId } });
  await audit(userId, "suppliers", created.id, "CREATE", null, created);
  await saveSupplierRate(userId, created.id, rate, new Date().toISOString().slice(0, 10), "Initial rate");
  return created;
}

export async function setSupplierActive(userId: string, supplierId: string, isActive: boolean) {
  const old = await prisma.supplier.findUniqueOrThrow({ where: { id: supplierId } });
  if (old.isDeleted) throw new Error("Supplier not found");
  const updated = await prisma.supplier.update({ where: { id: supplierId }, data: { isActive } });
  await audit(userId, "suppliers", supplierId, isActive ? "RESUME_SUPPLY" : "PAUSE_SUPPLY", old, updated);
  return updated;
}

export async function saveSupplierRate(userId: string, supplierId: string, rate: number, effectiveDate: string, note?: string) {
  const date = startOfDay(effectiveDate);
  const existing = await prisma.supplierRate.findFirst({ where: { supplierId, effectiveFrom: date, isDeleted: false } });
  if (existing) throw new Error("A rate already exists for that effective date");
  const created = await prisma.supplierRate.create({ data: { supplierId, rateMinorPerKg: toMinor(rate), effectiveFrom: date, note, createdById: userId } });
  await audit(userId, "supplier_rates", created.id, "CREATE", null, created);
  return created;
}

export async function createPurchase(userId: string, input: { supplierId: string; date: string; kg: number; rate?: number; note?: string }) {
  const date = startOfDay(input.date);
  const supplier = await prisma.supplier.findUniqueOrThrow({ where: { id: input.supplierId }, include: { rates: { where: { isDeleted: false, effectiveFrom: { lte: date } } } } });
  if (supplier.isDeleted) throw new Error("Supplier not found");
  if (!supplier.isActive && input.date >= businessToday()) throw new Error("This supplier's supply is paused");
  const settings = await getSettings();
  const rate = input.rate ?? (lookupRate(supplier.rates, date)?.rateMinorPerKg ?? toMinor(settings.standardBuyRate)) / 100;
  const rateMinor = toMinor(rate);
  const grams = toGrams(input.kg);
  const amountMinor = amountMinorFromGrams(grams, rateMinor, settings.rounding);
  const created = await prisma.purchase.create({ data: { supplierId: supplier.id, date, qtyGrams: grams, rateMinorPerKg: rateMinor, amountMinor, note: input.note, createdById: userId } });
  await audit(userId, "purchases", created.id, "CREATE", null, created);
  return created;
}

export async function createCustomer(userId: string, input: { id?: string; name: string; phone: string; address: string; notes: string; cycle: "DAILY" | "WEEKLY" | "MONTHLY"; defaultKg: number; rate: number; openingBalance: number; status: "ACTIVE" | "PAUSED" | "STOPPED" }) {
  const data = { name: input.name, phone: input.phone || null, address: input.address || null, notes: input.notes || null, cycle: input.cycle, defaultQtyGrams: toGrams(input.defaultKg), status: input.status, openingBalanceMinor: input.openingBalance * 100 };
  if (input.id) {
    const old = await prisma.customer.findUniqueOrThrow({ where: { id: input.id } });
    const updated = await prisma.customer.update({ where: { id: input.id }, data });
    await audit(userId, "customers", updated.id, "UPDATE", old, updated);
    return updated;
  }
  const created = await prisma.customer.create({ data: { ...data, createdById: userId } });
  await audit(userId, "customers", created.id, "CREATE", null, created);
  await saveCustomerRate(userId, created.id, input.rate, new Date().toISOString().slice(0, 10), "Initial rate");
  return created;
}

export async function saveCustomerRate(userId: string, customerId: string, rate: number, effectiveDate: string, note?: string) {
  const date = startOfDay(effectiveDate);
  const existing = await prisma.customerRate.findFirst({ where: { customerId, effectiveFrom: date, isDeleted: false } });
  if (existing) throw new Error("A rate already exists for that effective date");
  const created = await prisma.customerRate.create({ data: { customerId, rateMinorPerKg: toMinor(rate), effectiveFrom: date, note, createdById: userId } });
  await audit(userId, "customer_rates", created.id, "CREATE", null, created);
  return created;
}

export async function softDeleteRecord(userId: string, type: "customers" | "suppliers" | "sales" | "purchases" | "customerPayments" | "supplierPayments", id: string) {
  const delegates = { customers: prisma.customer, suppliers: prisma.supplier, sales: prisma.sale, purchases: prisma.purchase, customerPayments: prisma.customerPayment, supplierPayments: prisma.supplierPayment };
  const delegate = delegates[type] as unknown as { findUniqueOrThrow(args: { where: { id: string } }): Promise<{ id: string }>; update(args: { where: { id: string }; data: { isDeleted: boolean } }): Promise<unknown> };
  const old = await delegate.findUniqueOrThrow({ where: { id } });
  const updated = await delegate.update({ where: { id }, data: { isDeleted: true } });
  await audit(userId, type, id, "SOFT_DELETE", old, updated);
  return updated;
}

export async function recordAuditUpdate(userId: string, model: string, id: string, fn: (tx: Prisma.TransactionClient) => Promise<unknown>) {
  return prisma.$transaction(fn).then(async (result) => { await audit(userId, model, id, "UPDATE", null, result); return result; });
}
