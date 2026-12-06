import { NextResponse } from "next/server";
import { currentUser, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { customerSchema, idSchema } from "@/lib/validation";
import { createCustomer } from "@/lib/services/records";
import { listCustomerBalances } from "@/lib/services/ledger";
import { apiError } from "@/lib/http";
export async function GET(request: Request) {
 try { const user = await currentUser(); if (!user) throw new Error("UNAUTHENTICATED"); const url = new URL(request.url); const q = url.searchParams.get("q") ?? ""; const status = url.searchParams.get("status"); const cycle = url.searchParams.get("cycle"); const balances = await listCustomerBalances(); return NextResponse.json(balances.filter(c => (!q || `${c.name} ${c.phone ?? ""}`.toLowerCase().includes(q.toLowerCase())) && (!status || c.status === status) && (!cycle || c.cycle === cycle))); } catch(e) { return apiError(e); }
}
export async function POST(request: Request) {
 try { const user = await requireRole("OWNER"); const input = customerSchema.parse(await request.json()); return NextResponse.json(await createCustomer(user.id, input), { status: 201 }); } catch(e) { return apiError(e); }
}
export async function PATCH(request: Request) {
 try { const user = await requireRole("OWNER"); const input = customerSchema.extend({ id: idSchema }).parse(await request.json()); return NextResponse.json(await createCustomer(user.id, input)); } catch(e) { return apiError(e); }
}
export async function DELETE(request: Request) {
 try { const user = await requireRole("OWNER"); const { id } = zId.parse(await request.json()); const old = await prisma.customer.findUniqueOrThrow({ where: { id } }); const updated = await prisma.customer.update({ where: { id }, data: { isDeleted: true } }); const { audit } = await import("@/lib/services/audit"); await audit(user.id, "customers", id, "SOFT_DELETE", old, updated); return NextResponse.json({ ok: true }); } catch(e) { return apiError(e); }
}
import { z } from "zod";
const zId = z.object({ id: idSchema });
