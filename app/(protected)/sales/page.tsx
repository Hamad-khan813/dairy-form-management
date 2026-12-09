"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Minus, Plus, ShoppingBag, UserRoundPlus } from "lucide-react";

type Row = { customerId: string; name: string; cycle: string; qtyGrams: number; rateMinorPerKg: number; amountMinor: number; paidNowMinor: number; noMilk: boolean; saved: boolean };
type CustomerSale = { date: string; customerId: string; kg: string };
type WalkInSale = { date: string; kg: string; rate: string; paidNow: string; note: string };

const dateString = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
const money = (amount: number) => (amount / 100).toLocaleString(undefined, { maximumFractionDigits: 0 });

export default function SalesPage() {
  const [date, setDate] = useState(dateString(new Date()));
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [entryType, setEntryType] = useState<"customer" | "walk-in" | null>(null);
  const [customerSale, setCustomerSale] = useState<CustomerSale>({ date: dateString(new Date()), customerId: "", kg: "" });
  const [walkIn, setWalkIn] = useState<WalkInSale>({ date: dateString(new Date()), kg: "", rate: "220", paidNow: "", note: "" });

  async function load(day: string) {
    const response = await fetch(`/api/sales?date=${day}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Could not load sales");
    setRows(data.rows);
  }

  useEffect(() => {
    load(date).catch((error: unknown) => setErr(error instanceof Error ? error.message : "Could not load sales"));
  }, [date]);

  useEffect(() => {
    if (!customerSale.customerId && rows[0]) setCustomerSale((current) => ({ ...current, customerId: rows[0].customerId }));
  }, [rows, customerSale.customerId]);

  function change(index: number, patch: Partial<Row>) {
    setRows((current) => current.map((row, rowIndex) => {
      if (rowIndex !== index) return row;
      const next = { ...row, ...patch };
      next.amountMinor = Math.round(next.qtyGrams * next.rateMinorPerKg / 1000);
      return next;
    }));
  }

  const total = useMemo(() => rows.reduce((sum, row) => sum + row.amountMinor, 0), [rows]);

  async function saveDaily() {
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, rows: rows.map((row) => ({ customerId: row.customerId, kg: row.qtyGrams / 1000, noMilk: row.noMilk })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save sales");
      setMsg(`Saved ${data.length} customer entries.`);
      await load(date);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Save failed. Your entries are still here.");
    } finally {
      setBusy(false);
    }
  }

  async function saveCustomerSale(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "customer", ...customerSale, kg: Number(customerSale.kg) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save customer sale");
      const customer = rows.find((row) => row.customerId === customerSale.customerId);
      setMsg(`Saved ${customer?.name ?? "customer"} sale: ${customerSale.kg} kg.`);
      setCustomerSale((current) => ({ ...current, kg: "" }));
      if (customerSale.date === date) await load(date);
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Customer sale could not be saved");
    } finally {
      setBusy(false);
    }
  }

  async function saveWalkIn(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      const response = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "walk-in", ...walkIn, kg: Number(walkIn.kg), rate: Number(walkIn.rate), paidNow: Number(walkIn.paidNow || 0) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save one-time sale");
      setMsg(`One-time sale saved: PKR ${money(data.amountMinor)}.`);
      setWalkIn((current) => ({ ...current, kg: "", paidNow: "", note: "" }));
    } catch (error) {
      setErr(error instanceof Error ? error.message : "One-time sale could not be saved");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="sticky top-16 z-10 -mx-4 mb-5 border-b bg-[var(--wash)] px-4 py-3 md:top-0 md:mx-0 md:px-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><p className="text-sm text-[var(--muted)]">DAILY REGISTER</p><h1 className="text-2xl font-bold">Sales sheet</h1></div>
          <div className="flex items-center gap-2 rounded-xl border bg-white p-1">
            <button aria-label="Previous day" className="min-h-11 min-w-11 rounded-lg" onClick={() => { const day = new Date(`${date}T12:00:00`); day.setDate(day.getDate() - 1); setDate(dateString(day)); }}><ChevronLeft /></button>
            <input type="date" value={date} max={dateString(new Date())} onChange={(event) => setDate(event.target.value)} className="min-h-11 border-0 bg-transparent px-1" />
            <button aria-label="Next day" className="min-h-11 min-w-11 rounded-lg" onClick={() => { const day = new Date(`${date}T12:00:00`); day.setDate(day.getDate() + 1); setDate(dateString(day)); }}><ChevronRight /></button>
          </div>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--muted)]">{rows.length} active customers · kg per day</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => { setEntryType(entryType === "customer" ? null : "customer"); setCustomerSale((current) => ({ ...current, date })); }} className="flex min-h-11 items-center gap-2 rounded-xl border bg-white px-4 text-sm font-semibold"><UserRoundPlus size={17} />Record customer sale</button>
          <button onClick={() => { setEntryType(entryType === "walk-in" ? null : "walk-in"); setWalkIn((current) => ({ ...current, date })); }} className="flex min-h-11 items-center gap-2 rounded-xl border bg-white px-4 text-sm font-semibold"><ShoppingBag size={17} />One-time / walk-in sale</button>
        </div>
      </div>

      {entryType === "customer" && <form onSubmit={saveCustomerSale} className="mb-4 grid gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-4">
        <h2 className="col-span-full font-semibold">Record a sale for an existing customer</h2>
        <label className="text-xs font-medium sm:col-span-2">Customer<select required value={customerSale.customerId} onChange={(event) => setCustomerSale({ ...customerSale, customerId: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3">{rows.map((row) => <option key={row.customerId} value={row.customerId}>{row.name}</option>)}</select></label>
        <label className="text-xs font-medium">Milk date<input type="date" required max={dateString(new Date())} value={customerSale.date} onChange={(event) => setCustomerSale({ ...customerSale, date: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
        <label className="text-xs font-medium">Quantity (kg)<input inputMode="decimal" required min="0" step="0.001" value={customerSale.kg} onChange={(event) => setCustomerSale({ ...customerSale, kg: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
        <button disabled={busy || !rows.length} className="min-h-11 rounded-lg bg-[var(--green)] px-4 font-semibold text-white disabled:opacity-60">Save customer sale</button>
      </form>}

      {entryType === "walk-in" && <form onSubmit={saveWalkIn} className="mb-4 grid gap-3 rounded-2xl border bg-white p-4 sm:grid-cols-5">
        <h2 className="col-span-full font-semibold">Record a sale for a non-regular customer</h2>
        <label className="text-xs font-medium">Milk date<input type="date" required max={dateString(new Date())} value={walkIn.date} onChange={(event) => setWalkIn({ ...walkIn, date: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
        <label className="text-xs font-medium">Quantity (kg)<input inputMode="decimal" required min="0" step="0.001" value={walkIn.kg} onChange={(event) => setWalkIn({ ...walkIn, kg: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
        <label className="text-xs font-medium">Rate / kg<input inputMode="decimal" required value={walkIn.rate} onChange={(event) => setWalkIn({ ...walkIn, rate: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
        <label className="text-xs font-medium">Paid now<input inputMode="numeric" value={walkIn.paidNow} onChange={(event) => setWalkIn({ ...walkIn, paidNow: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
        <button disabled={busy} className="mt-auto min-h-11 rounded-lg bg-[var(--green)] px-4 font-semibold text-white">Save one-time sale</button>
        <label className="text-xs font-medium sm:col-span-5">Note (optional)<input value={walkIn.note} onChange={(event) => setWalkIn({ ...walkIn, note: event.target.value })} className="mt-1 min-h-11 w-full rounded-lg border px-3" /></label>
      </form>}

      {msg && <p role="status" className="mb-3 rounded-xl bg-green-50 p-3 text-sm text-green-800">{msg}</p>}
      {err && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</p>}

      <div className="space-y-2 pb-28">
        {rows.map((row, index) => <div key={row.customerId} className="grid grid-cols-[minmax(90px,1fr)_auto_auto] items-center gap-3 rounded-2xl border border-[var(--line)] bg-white p-3 sm:grid-cols-[minmax(140px,1fr)_auto_120px_100px]">
          <div className="min-w-0"><div className="truncate font-semibold">{row.name}</div><div className="mt-0.5 text-xs text-[var(--muted)]">{row.cycle.toLowerCase()} · PKR {row.rateMinorPerKg / 100}/kg</div></div>
          <div className="flex items-center rounded-xl border"><button aria-label={`Decrease ${row.name} by 0.25 kg`} onClick={() => change(index, { qtyGrams: Math.max(0, row.qtyGrams - 250), noMilk: row.qtyGrams <= 250 })} className="min-h-11 min-w-10 text-[var(--green)]"><Minus size={16} className="mx-auto" /></button><span className="min-w-14 text-center font-semibold num">{(row.qtyGrams / 1000).toFixed(2).replace(/0+$/, "").replace(/\.$/, "")}</span><button aria-label={`Increase ${row.name} by 0.25 kg`} onClick={() => change(index, { qtyGrams: row.qtyGrams + 250, noMilk: false })} className="min-h-11 min-w-10 text-[var(--green)]"><Plus size={16} className="mx-auto" /></button></div>
          <button aria-pressed={row.noMilk} onClick={() => change(index, { qtyGrams: 0, noMilk: !row.noMilk })} className={`min-h-11 rounded-xl border px-2 text-xs font-medium ${row.noMilk ? "border-amber-300 bg-amber-50 text-amber-800" : "text-slate-500"}`}>{row.noMilk ? "No milk" : "Set zero"}</button>
          <div className="col-span-3 flex justify-between border-t pt-2 text-sm sm:col-span-1 sm:block sm:border-0 sm:pt-0 sm:text-right"><span className="text-xs text-[var(--muted)] sm:hidden">Amount</span><span className="font-bold num">{money(row.amountMinor)} PKR</span></div>
        </div>)}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-white p-3 md:left-64"><div className="mx-auto flex max-w-5xl items-center justify-between gap-4"><div><div className="text-xs text-[var(--muted)]">RUNNING TOTAL</div><div className="text-xl font-bold num">{money(total)} <span className="text-sm font-medium">PKR</span></div></div><button disabled={busy} onClick={saveDaily} className="flex min-h-12 items-center gap-2 rounded-xl bg-[var(--green)] px-5 font-semibold text-white disabled:opacity-60"><Check size={18} />{busy ? "Saving…" : "Confirm day"}</button></div></div>
    </div>
  );
}
