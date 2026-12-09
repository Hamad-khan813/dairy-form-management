"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";

type Supplier = { id: string; name: string; isActive: boolean };
type Purchase = { id: string; supplierId: string; date: string; qtyGrams: number; amountMinor: number; supplier: { id: string; name: string } };
type PurchaseForm = { supplierId: string; date: string; kg: string; rate: string; note: string };

const businessDate = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const formatDate = (date: string) => new Date(date).toLocaleDateString(undefined, { timeZone: "Asia/Karachi", year: "numeric", month: "short", day: "numeric" });

export default function PurchasesPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [rows, setRows] = useState<Purchase[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [data, setData] = useState<PurchaseForm>({ supplierId: "", date: businessDate(), kg: "", rate: "", note: "" });

  async function load() {
    const [supplierResponse, purchaseResponse] = await Promise.all([fetch("/api/suppliers"), fetch("/api/purchases")]);
    const [supplierData, purchaseData] = await Promise.all([supplierResponse.json(), purchaseResponse.json()]);
    if (!supplierResponse.ok) throw new Error(supplierData.error ?? "Could not load suppliers");
    if (!purchaseResponse.ok) throw new Error(purchaseData.error ?? "Could not load purchases");
    setSuppliers(supplierData);
    setRows(purchaseData);
    setData((current) => ({ ...current, supplierId: current.supplierId || supplierData.find((supplier: Supplier) => supplier.isActive)?.id || "" }));
  }

  useEffect(() => {
    load().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load purchases"));
  }, []);

  const supplierGroups = useMemo(() => {
    const groups = new Map<string, { id: string; name: string; isActive: boolean; rows: Purchase[] }>();
    for (const supplier of suppliers) groups.set(supplier.id, { ...supplier, rows: [] });
    for (const purchase of rows) {
      let group = groups.get(purchase.supplierId);
      if (!group) {
        group = { id: purchase.supplierId, name: purchase.supplier.name, isActive: false, rows: [] };
        groups.set(purchase.supplierId, group);
      }
      group.rows.push(purchase);
    }
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [suppliers, rows]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, kg: Number(data.kg), ...(data.rate ? { rate: Number(data.rate) } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save purchase");
      setSuccess("Milk supply recorded.");
      setFormOpen(false);
      setData((current) => ({ ...current, kg: "", rate: "", note: "" }));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save purchase");
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-end justify-between gap-3"><div><div className="text-sm text-[var(--muted)]">MILK INTAKE</div><h1 className="text-2xl font-bold">Purchases</h1></div><button onClick={() => setFormOpen(!formOpen)} disabled={!suppliers.some((supplier) => supplier.isActive)} className="flex min-h-12 items-center gap-2 rounded-xl bg-[var(--green)] px-4 font-semibold text-white disabled:opacity-50"><Plus size={18} />Add purchase</button></div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="mt-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">{success}</p>}

      {formOpen && <form onSubmit={save} className="my-5 grid gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-2">
        <h2 className="col-span-full font-semibold">Record milk supply</h2>
        <label className="text-sm">Supplier<select required value={data.supplierId} onChange={(event) => setData({ ...data, supplierId: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3">{suppliers.filter((supplier) => supplier.isActive).map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label>
        <label className="text-sm">Supply date<input type="date" required max={businessDate()} value={data.date} onChange={(event) => setData({ ...data, date: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
        <label className="text-sm">Quantity (kg)<input inputMode="decimal" required min="0" step="0.001" value={data.kg} onChange={(event) => setData({ ...data, kg: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
        <label className="text-sm">Rate / kg override (optional)<input inputMode="decimal" value={data.rate} onChange={(event) => setData({ ...data, rate: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
        <label className="text-sm sm:col-span-2">Notes<input value={data.note} onChange={(event) => setData({ ...data, note: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
        <div className="flex gap-2"><button type="button" onClick={() => setFormOpen(false)} className="min-h-11 rounded-xl border px-4">Cancel</button><button className="min-h-11 rounded-xl bg-[var(--green)] px-4 font-semibold text-white">Save purchase</button></div>
      </form>}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {supplierGroups.map((supplier) => <section key={supplier.id} className="rounded-2xl border border-[var(--line)] bg-white p-4">
          <div className="flex items-start justify-between gap-3 border-b pb-3"><div><h2 className="font-semibold">{supplier.name}</h2><p className="mt-1 text-xs text-[var(--muted)]">{supplier.isActive ? "Supply active" : "Supply paused"} · {supplier.rows.length} recorded {supplier.rows.length === 1 ? "supply" : "supplies"}</p></div><div className="text-right text-xs text-[var(--muted)]">Total milk<br /><b className="text-sm text-[var(--ink)]">{(supplier.rows.reduce((sum, purchase) => sum + purchase.qtyGrams, 0) / 1000).toFixed(2)} kg</b></div></div>
          {supplier.rows.length === 0 ? <p className="py-4 text-sm text-[var(--muted)]">No milk supply recorded yet.</p> : <ul className="divide-y">{supplier.rows.map((purchase) => <li key={purchase.id} className="flex items-center justify-between gap-3 py-3"><div><div className="font-medium">{(purchase.qtyGrams / 1000).toFixed(2)} kg milk</div><div className="mt-0.5 text-xs text-[var(--muted)]">{formatDate(purchase.date)}</div></div><b className="text-sm">PKR {(purchase.amountMinor / 100).toLocaleString()}</b></li>)}</ul>}
        </section>)}
      </div>
      {supplierGroups.length === 0 && <p className="mt-5 rounded-2xl border bg-white p-5 text-sm text-[var(--muted)]">Add a supplier to start recording milk supplies.</p>}
    </div>
  );
}
