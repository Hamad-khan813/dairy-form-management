import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getCustomerBalance, getSupplierBalance } from "@/lib/services/ledger";
import { apiError } from "@/lib/http";

const schema = z.object({
  type: z.enum(["customer", "supplier"]),
  id: z.string().min(1),
});

export async function GET(request: Request) {
  try {
    if (!(await currentUser())) throw new Error("UNAUTHENTICATED");

    const { type, id } = schema.parse(Object.fromEntries(new URL(request.url).searchParams));

    if (type === "customer") {
      const [customer, sales, payments, balanceMinor] = await Promise.all([
        prisma.customer.findUniqueOrThrow({
          where: { id },
          include: {
            rates: {
              where: { isDeleted: false },
              orderBy: { effectiveFrom: "desc" },
            },
          },
        }),
        prisma.sale.findMany({
          where: { customerId: id, isDeleted: false },
          orderBy: { date: "desc" },
        }),
        prisma.customerPayment.findMany({
          where: { customerId: id, isDeleted: false },
          orderBy: { date: "desc" },
        }),
        getCustomerBalance(id),
      ]);

      return NextResponse.json({ entity: customer, sales, payments, balanceMinor });
    }

    const [supplier, purchases, payments, balanceMinor] = await Promise.all([
      prisma.supplier.findUniqueOrThrow({
        where: { id },
        include: {
          rates: {
            where: { isDeleted: false },
            orderBy: { effectiveFrom: "desc" },
          },
        },
      }),
      prisma.purchase.findMany({
        where: { supplierId: id, isDeleted: false },
        orderBy: { date: "desc" },
      }),
      prisma.supplierPayment.findMany({
        where: { supplierId: id, isDeleted: false },
        orderBy: { date: "desc" },
      }),
      getSupplierBalance(id),
    ]);

    return NextResponse.json({ entity: supplier, purchases, payments, balanceMinor });
  } catch (error) {
    return apiError(error);
  }
}
