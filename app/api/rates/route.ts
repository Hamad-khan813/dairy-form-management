import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { saveCustomerRate, saveSupplierRate } from "@/lib/services/records";
const schema = z.object({ type: z.enum(["customer", "supplier"]), entityId: z.string().min(1), rate: z.number().finite().min(0), effectiveDate: z.iso.date(), note: z.string().max(500).optional() });
export async function POST(request: Request) { try { const user = await requireRole("OWNER"); const input = schema.parse(await request.json()); const created = input.type === "customer" ? await saveCustomerRate(user.id, input.entityId, input.rate, input.effectiveDate, input.note) : await saveSupplierRate(user.id, input.entityId, input.rate, input.effectiveDate, input.note); return NextResponse.json(created, { status: 201 }); } catch(e) { return apiError(e); } }
