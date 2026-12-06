import { prisma } from "@/lib/prisma";
import { customerBalance, supplierBalance } from "@/lib/domain";

export async function getCustomerBalance(customerId: string) {
  const customer = await prisma.customer.findUniqueOrThrow({ where: { id: customerId }, include: { sales: { where: { isDeleted: false } }, payments: { where: { isDeleted: false } } } });
  return customerBalance(customer.openingBalanceMinor, customer.sales, customer.payments);
}

export async function getSupplierBalance(supplierId: string) {
  const supplier = await prisma.supplier.findUniqueOrThrow({ where: { id: supplierId }, include: { purchases: { where: { isDeleted: false } }, payments: { where: { isDeleted: false } } } });
  return supplierBalance(supplier.openingBalanceMinor, supplier.purchases, supplier.payments as { amountMinor: number; type: "PAYMENT" | "ADVANCE" | "DEDUCTION" }[]);
}

export async function listCustomerBalances() {
  const customers = await prisma.customer.findMany({ where: { isDeleted: false }, include: { sales: { where: { isDeleted: false } }, payments: { where: { isDeleted: false } } } });
  return customers.map(({ sales, payments, ...customer }) => {
    let available = payments.reduce((sum, payment) => sum + payment.amountMinor, 0);
    const ordered = [...sales].sort((a, b) => a.date.getTime() - b.date.getTime());
    let oldestUnpaidDate: Date | null = null;
    for (const sale of ordered) {
      available += sale.paidNowMinor;
      const due = sale.amountMinor - Math.min(sale.amountMinor, available);
      available = Math.max(0, available - sale.amountMinor);
      if (due > 0 && !oldestUnpaidDate) oldestUnpaidDate = sale.date;
    }
    return { ...customer, balanceMinor: customerBalance(customer.openingBalanceMinor, sales, payments), oldestUnpaidDate };
  });
}

export async function listSupplierBalances() {
  const suppliers = await prisma.supplier.findMany({ where: { isDeleted: false }, include: { purchases: { where: { isDeleted: false } }, payments: { where: { isDeleted: false } } } });
  return suppliers.map(({ purchases, payments, ...supplier }) => ({ ...supplier, balanceMinor: supplierBalance(supplier.openingBalanceMinor, purchases, payments as { amountMinor: number; type: "PAYMENT" | "ADVANCE" | "DEDUCTION" }[]) }));
}
