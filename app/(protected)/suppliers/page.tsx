"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Pause, Play, Plus, Trash2, X } from "lucide-react";

type Supplier = {
  id: string;
  name: string;
  phone: string | null;
  location: string | null;
  notes: string | null;
  paymentTerms: string;
  openingBalanceMinor: number;
  balanceMinor: number;
  isActive: boolean;
};

const blank = { name: "", phone: "", location: "", notes: "", paymentTerms: "DAILY", rate: "170", openingBalance: "0" };

export default function SuppliersPage() {
  const [items, setItems] = useState<Supplier[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState("");
  const [data, setData] = useState({ ...blank });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busyId, setBusyId] = useState("");

  async function load() {
    const response = await fetch("/api/suppliers");
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? "Could not load suppliers");
    setItems(result);
  }

  useEffect(() => {
    load().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Could not load suppliers"));
  }, []);

  function closeForm() {
    setFormOpen(false);
    setEditing("");
    setData({ ...blank });
  }

  function edit(supplier: Supplier) {
    setEditing(supplier.id);
    setData({
      ...blank,
      name: supplier.name,
      phone: supplier.phone ?? "",
      location: supplier.location ?? "",
      notes: supplier.notes ?? "",
      paymentTerms: supplier.paymentTerms,
      openingBalance: String(supplier.openingBalanceMinor / 100),
    });
    setFormOpen(true);
    setError("");
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/suppliers", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, rate: Number(data.rate), openingBalance: Number(data.openingBalance), ...(editing ? { id: editing } : {}) }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save supplier");
      setSuccess(editing ? "Supplier details updated." : "Supplier added.");
      closeForm();
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save supplier");
    }
  }

  async function toggleSupply(supplier: Supplier) {
    setBusyId(supplier.id);
    setError("");
    setSuccess("");
    try {
      const action = supplier.isActive ? "PAUSE" : "RESUME";
      const response = await fetch("/api/suppliers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: supplier.id, action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? `Could not ${action.toLowerCase()} supply`);
      setSuccess(`${supplier.name}'s supply was ${action === "PAUSE" ? "paused" : "resumed"}.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update supply");
    } finally {
      setBusyId("");
    }
  }

  async function remove(supplier: Supplier) {
    if (!window.confirm(`Delete ${supplier.name}? Their purchases and ledger history will be kept.`)) return;
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/suppliers", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: supplier.id }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not delete supplier");
      setSuccess(`${supplier.name} was deleted.`);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete supplier");
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="flex items-end justify-between gap-3"><div><div className="text-sm text-[var(--muted)]">SUPPLIER DIRECTORY</div><h1 className="text-2xl font-bold">Suppliers</h1></div><button onClick={() => { setEditing(""); setData({ ...blank }); setFormOpen(true); setError(""); }} className="flex min-h-12 items-center gap-2 rounded-xl bg-[var(--green)] px-4 font-semibold text-white"><Plus size={18} />Add supplier</button></div>
      {error && <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {success && <p role="status" className="mt-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">{success}</p>}

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {items.map((supplier) => <article key={supplier.id} className="rounded-2xl border bg-white p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0"><Link href={`/suppliers/${supplier.id}`} className="font-semibold hover:underline">{supplier.name}</Link><div className="mt-1 text-xs text-[var(--muted)]">{supplier.phone || "No phone"}{supplier.location ? ` · ${supplier.location}` : ""} · paid {supplier.paymentTerms.toLowerCase()}</div></div>
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${supplier.isActive ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-800"}`}>{supplier.isActive ? "Supply active" : "Supply paused"}</span>
          </div>
          <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t pt-3">
            <div><div className="text-xs text-[var(--muted)]">Balance</div><div className="font-bold">PKR {(supplier.balanceMinor / 100).toLocaleString()}</div></div>
            <div className="flex flex-wrap gap-2">
              <button disabled={busyId === supplier.id} onClick={() => toggleSupply(supplier)} className="flex min-h-10 items-center gap-1.5 rounded-lg border px-3 text-sm disabled:opacity-60">{supplier.isActive ? <Pause size={15} /> : <Play size={15} />}{supplier.isActive ? "Pause supply" : "Resume supply"}</button>
              <button onClick={() => edit(supplier)} className="min-h-10 rounded-lg border px-3 text-sm">Edit</button>
              <button onClick={() => remove(supplier)} aria-label={`Delete ${supplier.name}`} title="Delete supplier" className="flex min-h-10 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-sm text-red-700"><Trash2 size={15} /><span className="hidden sm:inline">Delete</span></button>
            </div>
          </div>
        </article>)}
      </div>

      {formOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm(); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="supplier-dialog-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-xl sm:p-6">
          <div className="mb-4 flex items-center justify-between"><h2 id="supplier-dialog-title" className="text-lg font-semibold">{editing ? "Edit supplier" : "New supplier"}</h2><button aria-label="Close dialog" onClick={closeForm} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button></div>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Name<input required value={data.name} onChange={(event) => setData({ ...data, name: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
            <label className="text-sm">Phone<input value={data.phone} onChange={(event) => setData({ ...data, phone: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
            <label className="text-sm">Village / location<input value={data.location} onChange={(event) => setData({ ...data, location: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
            {!editing && <label className="text-sm">Rate / kg (PKR)<input required inputMode="decimal" value={data.rate} onChange={(event) => setData({ ...data, rate: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>}
            <label className="text-sm">Opening balance<input inputMode="decimal" value={data.openingBalance} onChange={(event) => setData({ ...data, openingBalance: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
            <label className="text-sm">Payment terms<select value={data.paymentTerms} onChange={(event) => setData({ ...data, paymentTerms: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3">{["DAILY", "WEEKLY", "MONTHLY"].map((term) => <option key={term}>{term}</option>)}</select></label>
            <label className="text-sm sm:col-span-2">Notes<input value={data.notes} onChange={(event) => setData({ ...data, notes: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
            <div className="flex justify-end gap-2 sm:col-span-2"><button type="button" onClick={closeForm} className="min-h-11 rounded-xl border px-4">Cancel</button><button className="min-h-11 rounded-xl bg-[var(--green)] px-5 font-semibold text-white">Save supplier</button></div>
          </form>
        </section>
      </div>}
    </div>
  );
}
