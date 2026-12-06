import { NextResponse } from "next/server";
import { currentUser } from "@/lib/auth";
import { listCustomerBalances, listSupplierBalances } from "@/lib/services/ledger";
import { apiError } from "@/lib/http";
export async function GET() { try { if (!(await currentUser())) throw new Error("UNAUTHENTICATED"); const [customers, suppliers] = await Promise.all([listCustomerBalances(), listSupplierBalances()]); const receivables = customers.filter(x => x.balanceMinor > 0).sort((a,b)=>b.balanceMinor-a.balanceMinor); const payables = suppliers.filter(x => x.balanceMinor > 0).sort((a,b)=>b.balanceMinor-a.balanceMinor); return NextResponse.json({ receivables, payables }); } catch(e) { return apiError(e); } }
