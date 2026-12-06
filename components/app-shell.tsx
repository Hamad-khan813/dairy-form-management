"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, Milk, ShoppingBasket, Users, Truck, ChartNoAxesCombined, Settings, LogOut, Menu, X, Banknote } from "lucide-react";

const items = [
  ["Dashboard", "/dashboard", LayoutDashboard], ["Sales", "/sales", Milk], ["Purchases", "/purchases", ShoppingBasket], ["Payments", "/payments", Banknote], ["Customers", "/customers", Users], ["Suppliers", "/suppliers", Truck], ["Reports", "/reports", ChartNoAxesCombined], ["Settings", "/settings", Settings],
] as const;
export function AppShell({ children, user }: { children: React.ReactNode; user: { name: string; role: string } }) {
  const path = usePathname(); const router = useRouter(); const [open, setOpen] = useState(false);
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.push("/login"); router.refresh(); }
  return <div className="min-h-screen md:flex">
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[var(--line)] bg-white px-4 md:hidden"><Link href="/" className="font-bold text-[var(--green)]">Green Valley Dairy</Link><button aria-label="Toggle menu" className="rounded-xl p-3" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button></header>
    <aside className={`${open?"block":"hidden"} fixed inset-x-0 top-16 z-20 border-b bg-white p-3 md:sticky md:top-0 md:block md:h-screen md:w-64 md:border-b-0 md:border-r md:p-5`}>
      <div className="mb-8 hidden px-3 pt-3 md:block"><div className="text-lg font-bold text-[var(--green)]">Green Valley</div><div className="text-xs text-[var(--muted)]">DAIRY MANAGEMENT</div></div>
      <nav className="grid grid-cols-2 gap-2 md:grid-cols-1">{items.map(([label, href, Icon]) => <Link key={href} href={href} onClick={()=>setOpen(false)} className={`flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-medium ${path===href?"bg-[#e8f2ec] text-[var(--green)]":"text-slate-600 hover:bg-slate-50"}`}><Icon size={18}/>{label}</Link>)}</nav>
      <div className="mt-7 hidden border-t pt-5 md:block"><div className="px-3 text-sm font-semibold">{user.name}</div><div className="px-3 text-xs uppercase text-[var(--muted)]">{user.role.toLowerCase()}</div><button onClick={logout} className="mt-4 flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm text-slate-600 hover:bg-slate-50"><LogOut size={18}/>Log out</button></div>
    </aside>
    <main className="min-w-0 flex-1 px-4 pb-24 pt-5 md:px-8 md:pt-8">{children}</main>
    <button onClick={logout} className="fixed bottom-4 right-4 z-10 flex min-h-12 items-center gap-2 rounded-full bg-white px-4 text-sm shadow-lg md:hidden"><LogOut size={16}/>Log out</button>
  </div>;
}
