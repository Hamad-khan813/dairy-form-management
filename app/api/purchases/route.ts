import { NextResponse } from "next/server";
import { z } from "zod";
import { currentUser, requireRole } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createPurchase, softDeleteRecord } from "@/lib/services/records";
import { dateSchema, idSchema, kgSchema, moneySchema } from "@/lib/validation";
import { apiError } from "@/lib/http";
const schema = z.object({ supplierId: idSchema, date: dateSchema, kg: kgSchema, rate: moneySchema.optional(), note: z.string().max(500).optional() });
export async function GET() { try { if (!(await currentUser())) throw new Error("UNAUTHENTICATED"); return NextResponse.json(await prisma.purchase.findMany({ where: { isDeleted: false }, include: { supplier: true }, orderBy: { date: "desc" }, take: 300 })); } catch(e) { return apiError(e); } }
export async function POST(request: Request) { try { const user = await currentUser(); if (!user) throw new Error("UNAUTHENTICATED"); const input = schema.parse(await request.json()); const today = new Date().toISOString().slice(0, 10); if (user.role === "STAFF" && input.date !== today) throw new Error("FORBIDDEN"); return NextResponse.json(await createPurchase(user.id, input), { status: 201 }); } catch(e) { return apiError(e); } }
export async function DELETE(request: Request) { try { const user = await requireRole("OWNER"); const { id } = z.object({id:idSchema}).parse(await request.json()); return NextResponse.json(await softDeleteRecord(user.id, "purchases", id)); } catch(e) { return apiError(e); } }
