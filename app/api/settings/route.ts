import { NextResponse } from "next/server";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { getSettings, updateSettings } from "@/lib/services/settings";
import { apiError } from "@/lib/http";
const schema = z.object({ farmName: z.string().trim().min(1).max(120), currency: z.string().trim().length(3).transform(v => v.toUpperCase()), rounding: z.enum(["NEAREST", "FLOOR", "CEILING"]), standardSellRate: z.number().finite().min(0), standardBuyRate: z.number().finite().min(0) });
export async function GET() { try { await requireRole("OWNER"); return NextResponse.json(await getSettings()); } catch(e) { return apiError(e); } }
export async function PUT(request: Request) { try { const user = await requireRole("OWNER"); return NextResponse.json(await updateSettings(user.id, schema.parse(await request.json()))); } catch(e) { return apiError(e); } }
