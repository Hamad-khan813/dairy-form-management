import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { listCustomerBalances, listSupplierBalances } from "@/lib/services/ledger";
import { apiError } from "@/lib/http";
export async function GET() {
 try {
  const user = await currentUser(); if (!user) throw new Error("UNAUTHENTICATED");
  const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: process.env.APP_TIMEZONE ?? "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const today = new Date(`${localDate}T00:00:00.000Z`);
  const [sales, purchases, customerPayments, supplierPayments, customers, suppliers, allSales, allPurchases] = await Promise.all([
   prisma.sale.findMany({ where: { date: today, isDeleted: false } }),
   prisma.purchase.findMany({ where: { date: today, isDeleted: false } }),
   prisma.customerPayment.findMany({ where: { date: today, isDeleted: false } }),
   prisma.supplierPayment.findMany({ where: { date: today, isDeleted: false } }),
   listCustomerBalances(),
   listSupplierBalances(),
   prisma.sale.aggregate({ where: { isDeleted: false }, _sum: { qtyGrams: true } }),
   prisma.purchase.aggregate({ where: { isDeleted: false }, _sum: { qtyGrams: true } })
  ]);
  const stockGrams = (allPurchases._sum.qtyGrams ?? 0) - (allSales._sum.qtyGrams ?? 0);
  return NextResponse.json({ kgBought: purchases.reduce((s,x)=>s+x.qtyGrams,0), kgSold: sales.reduce((s,x)=>s+x.qtyGrams,0), stockGrams, cashReceivedMinor: sales.reduce((s,x)=>s+x.paidNowMinor,0)+customerPayments.reduce((s,x)=>s+x.amountMinor,0), cashPaidMinor: supplierPayments.filter(x=>x.type!=="DEDUCTION").reduce((s,x)=>s+x.amountMinor,0), receivablesMinor: customers.reduce((s,x)=>s+Math.max(x.balanceMinor,0),0), payablesMinor: suppliers.reduce((s,x)=>s+Math.max(x.balanceMinor,0),0) });
 } catch(e) { return apiError(e); }
}
