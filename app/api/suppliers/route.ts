import { NextResponse } from "next/server";
import { currentUser, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { supplierSchema, idSchema } from "@/lib/validation";
import { saveSupplier, setSupplierActive } from "@/lib/services/records";
import { listSupplierBalances } from "@/lib/services/ledger";
import { apiError } from "@/lib/http";
import { z } from "zod";
export async function GET() { try { if (!(await currentUser())) throw new Error("UNAUTHENTICATED"); return NextResponse.json(await listSupplierBalances()); } catch(e) { return apiError(e); } }
export async function POST(request: Request) { try { const user = await requireRole("OWNER"); return NextResponse.json(await saveSupplier(user.id, supplierSchema.parse(await request.json())), { status: 201 }); } catch(e) { return apiError(e); } }
export async function PATCH(request: Request) { try { const user = await requireRole("OWNER"); const body = await request.json(); if (body.action === "PAUSE" || body.action === "RESUME") { const input = z.object({ id: idSchema, action: z.enum(["PAUSE", "RESUME"]) }).parse(body); return NextResponse.json(await setSupplierActive(user.id, input.id, input.action === "RESUME")); } const input = supplierSchema.extend({ id: idSchema }).parse(body); return NextResponse.json(await saveSupplier(user.id, input)); } catch(e) { return apiError(e); } }
export async function DELETE(request: Request) { try { const user = await requireRole("OWNER"); const { id } = z.object({id:idSchema}).parse(await request.json()); const old = await prisma.supplier.findUniqueOrThrow({ where: { id } }); const updated = await prisma.supplier.update({ where: { id }, data: { isDeleted: true, isActive: false } }); const { audit } = await import("@/lib/services/audit"); await audit(user.id, "suppliers", id, "SOFT_DELETE", old, updated); return NextResponse.json({ ok: true }); } catch(e) { return apiError(e); } }
