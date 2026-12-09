"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Trash2, X } from "lucide-react";

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  cycle: string;
  status: string;
  defaultQtyGrams: number;
  openingBalanceMinor: number;
  balanceMinor: number;
};

const blank = { name: "", phone: "", address: "", notes: "", cycle: "DAILY", defaultKg: "1.5", rate: "220", openingBalance: "0", status: "ACTIVE" };

export default function CustomersPage() {
  const [items, setItems] = useState<Customer[]>([]);
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [data, setData] = useState({ ...blank });
  const [editing, setEditing] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`/api/customers?q=${encodeURIComponent(query)}`);
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Could not load customers");
    setItems(result);
  }, [query]);

  useEffect(() => {
    load().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load customers"));
  }, [load]);

  function closeForm() {
    setFormOpen(false);
    setEditing("");
    setData({ ...blank });
  }

  function edit(customer: Customer) {
    setEditing(customer.id);
    setData({
      ...blank,
      name: customer.name,
      phone: customer.phone ?? "",
      address: customer.address ?? "",
      notes: customer.notes ?? "",
      cycle: customer.cycle,
      defaultKg: String(customer.defaultQtyGrams / 1000),
      openingBalance: String(customer.openingBalanceMinor / 100),
      status: customer.status,
    });
    setFormOpen(true);
    setError("");
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/customers", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, defaultKg: Number(data.defaultKg), rate: Number(data.rate), openingBalance: Number(data.openingBalance), ...(editing ? { id: editing } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save customer");
      setSuccess(editing ? "Customer updated." : "Customer added.");
      closeForm();
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save customer");
    }
  }

  async function remove(customer: Customer) {
    if (!window.confirm(`Delete ${customer.name}? Their sales and ledger history will be kept.`)) return;
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/customers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: customer.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not delete customer");
      setSuccess(`${customer.name} was deleted.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete customer");
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><div className="text-sm text-[var(--muted)]">CUSTOMER DIRECTORY</div><h1 className="text-2xl font-bold">Customers</h1></div>
        <button onClick={() => { setEditing(""); setData({ ...blank }); setFormOpen(true); setError(""); }} className="flex min-h-12 items-center gap-2 rounded-xl bg-[var(--green)] px-4 font-semibold text-white"><Plus size={18} />Add customer</button>
      </div>

      <div className="my-5 flex min-h-12 items-center gap-3 rounded-xl border bg-white px-3"><Search size={18} className="text-slate-400" /><input placeholder="Search name or phone" aria-label="Search customers" className="min-w-0 flex-1 outline-none" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      {success && <p role="status" className="mb-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">{success}</p>}
      {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="space-y-2">
        {items.map((customer) => <article key={customer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white p-4">
          <div className="min-w-0"><Link href={`/customers/${customer.id}`} className="font-semibold hover:underline">{customer.name}</Link><div className="mt-1 text-xs text-[var(--muted)]">{customer.phone || "No phone"} · {customer.cycle.toLowerCase()} · {(customer.defaultQtyGrams / 1000).toFixed(2)} kg/day · {customer.status.toLowerCase()}</div></div>
          <div className="flex items-center gap-2">
            <div className="mr-2 text-right"><div className="text-xs text-[var(--muted)]">Balance</div><div className="font-bold">PKR {(customer.balanceMinor / 100).toLocaleString()}</div></div>
            <button onClick={() => edit(customer)} className="min-h-11 rounded-lg border px-3 text-sm">Edit</button>
            <button onClick={() => remove(customer)} aria-label={`Delete ${customer.name}`} title="Delete customer" className="flex min-h-11 items-center gap-2 rounded-lg border border-red-200 px-3 text-sm text-red-700"><Trash2 size={16} /><span className="hidden sm:inline">Delete</span></button>
          </div>
        </article>)}
      </div>

      {formOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="customer-dialog-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
          <div className="mb-4 flex items-center justify-between"><h2 id="customer-dialog-title" className="text-lg font-semibold">{editing ? "Edit customer" : "New customer"}</h2><button aria-label="Close dialog" onClick={closeForm} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button></div>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Name<input required className="mt-1 min-h-11 w-full rounded-lg border px-3" value={data.name} onChange={(event) => setData({ ...data, name: event.target.value })} /></label>
            <label className="text-sm">Phone<input className="mt-1 min-h-11 w-full rounded-lg border px-3" value={data.phone} onChange={(event) => setData({ ...data, phone: event.target.value })} /></label>
            <label className="text-sm">Billing cycle<select className="mt-1 min-h-11 w-full rounded-lg border px-3" value={data.cycle} onChange={(event) => setData({ ...data, cycle: event.target.value })}>{["DAILY", "WEEKLY", "MONTHLY"].map((cycle) => <option key={cycle}>{cycle}</option>)}</select></label>
            <label className="text-sm">Default kg / day<input inputMode="decimal" className="mt-1 min-h-11 w-full rounded-lg border px-3" value={data.defaultKg} onChange={(event) => setData({ ...data, defaultKg: event.target.value })} /></label>
            <label className="text-sm">Rate / kg<input inputMode="decimal" className="mt-1 min-h-11 w-full rounded-lg border px-3" value={data.rate} onChange={(event) => setData({ ...data, rate: event.target.value })} /></label>
            <label className="text-sm">Opening balance (PKR; negative = advance)<input inputMode="numeric" className="mt-1 min-h-11 w-full rounded-lg border px-3" value={data.openingBalance} onChange={(event) => setData({ ...data, openingBalance: event.target.value })} /></label>
            <label className="text-sm">Status<select className="mt-1 min-h-11 w-full rounded-lg border px-3" value={data.status} onChange={(event) => setData({ ...data, status: event.target.value })}>{["ACTIVE", "PAUSED", "STOPPED"].map((status) => <option key={status}>{status}</option>)}</select></label>
            <label className="text-sm">Address<input className="mt-1 min-h-11 w-full rounded-lg border px-3" value={data.address} onChange={(event) => setData({ ...data, address: event.target.value })} /></label>
            <label className="text-sm sm:col-span-2">Notes<input className="mt-1 min-h-11 w-full rounded-lg border px-3" value={data.notes} onChange={(event) => setData({ ...data, notes: event.target.value })} /></label>
            <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={closeForm} className="min-h-11 rounded-xl border px-4">Cancel</button><button className="min-h-11 rounded-xl bg-[var(--green)] px-5 font-semibold text-white">Save customer</button></div>
          </form>
        </section>
      </div>}
    </div>
  );
}
