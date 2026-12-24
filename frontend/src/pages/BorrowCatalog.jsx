import React, { useMemo, useState } from "react";
import { ArrowRight, Package, PackageSearch, Search, X } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/borrow";
import { borrowVisual } from "@/lib/borrowVisual";
import { PageHeader } from "@/components/PageHeader";
import { StickyBar } from "@/components/StickyBar";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { BorrowRequestDialog } from "@/components/BorrowRequestDialog";
import { cn } from "@/lib/utils";

/**
 * One piece of equipment. The whole card is clickable. The lift on hover happens on the inner card while the outer wrapper stays
 * put, so the pointer never "falls off" the edge of a card that just moved (which made the hover flicker). Unavailable items do not react.
 */
export function ItemCard({ item, onBorrow }) {
  const v = borrowVisual(item.category);
  const Icon = v.icon;
  const out = item.available < 1;
  const pct = Math.round((item.available / Math.max(1, item.quantity)) * 100);
  const open = () => { if (!out) onBorrow(item); };
  return (
    <div className="group/card h-full">
      <article onClick={open} className={cn("flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-[transform,box-shadow,border-color] duration-200 ease-out motion-reduce:transition-none",
        out ? "cursor-default" : "cursor-pointer group-hover/card:-translate-y-1 group-hover/card:border-slate-300 group-hover/card:shadow-lg group-hover/card:shadow-slate-200/80 group-focus-within/card:border-brand/50 group-active/card:translate-y-0 group-active/card:shadow-md")}>
        <div className={cn("relative grid h-36 shrink-0 place-items-center overflow-hidden bg-gradient-to-br", v.bg)}>
          <Icon size={58} strokeWidth={1.3} className={cn(v.text, "transition-transform duration-300 ease-out motion-reduce:transition-none", out ? "opacity-40 grayscale" : "group-hover/card:scale-110")} />
          <span className="absolute left-3 top-3 max-w-[55%] truncate rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur">{item.category}</span>
          <span className={cn("absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm backdrop-blur", out ? "bg-rose-50/95 text-rose-700" : "bg-white/90 text-emerald-700")}>
            <span className={cn("size-1.5 rounded-full", out ? "bg-rose-500" : "bg-emerald-500")} />{out ? "Unavailable" : `${item.available} available`}
          </span>
        </div>
        <div className="flex flex-1 flex-col p-4">
          <h3 className="text-[15px] font-semibold leading-snug text-slate-900">{item.name}</h3>
          {item.asset_tag && <p className="mt-0.5 font-mono text-[11px] text-slate-400">{item.asset_tag}</p>}
          <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-[13px] leading-5 text-slate-500">{item.description || "Ready to borrow from the IT Department."}</p>
          <div className="mt-auto pt-4">
            <div className="mb-3 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${item.available} of ${item.quantity} available`}><div className={cn("h-full rounded-full transition-[width]", out ? "bg-rose-300" : v.bar)} style={{ width: `${pct}%` }} /></div>
              <span className="text-[11px] font-medium tabular-nums text-slate-500">{item.available} of {item.quantity}</span>
            </div>
            <Button variant="outline" disabled={out} onClick={(e) => { e.stopPropagation(); open(); }}
              className={cn("w-full justify-between rounded-xl border-slate-200 font-semibold transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand/40", !out && "group-hover/card:border-brand group-hover/card:bg-brand group-hover/card:text-white hover:bg-brand-dark hover:text-white")}>
              {out ? "Currently unavailable" : "Borrow"}{!out && <ArrowRight size={15} className="transition-transform duration-200 group-hover/card:translate-x-0.5 motion-reduce:transition-none" />}
            </Button>
          </div>
        </div>
      </article>
    </div>
  );
}

const Skeleton = () => <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="h-36 animate-pulse bg-slate-100" /><div className="space-y-2.5 p-4"><div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" /><div className="h-3 w-full animate-pulse rounded bg-slate-100" /><div className="h-9 animate-pulse rounded-xl bg-slate-100" /></div></div>;

export function BorrowCatalog({ notify, onSubmitted }) {
  const { data: items, loading, reload } = useLoad("/borrow/items", notify);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [onlyFree, setOnlyFree] = useState(false);
  const [dialogItem, setDialogItem] = useState(null); // null = closed, {} = open without a preselected item

  const categories = useMemo(() => { const m = new Map(); items.forEach((i) => m.set(i.category, (m.get(i.category) || 0) + 1)); return [...m].sort((a, b) => a[0].localeCompare(b[0])); }, [items]);
  const q = query.trim().toLowerCase();
  const filtered = items.filter((i) => (category === "all" || i.category === category) && (!onlyFree || i.available > 0) && (!q || `${i.name} ${i.category} ${i.asset_tag || ""} ${i.description || ""}`.toLowerCase().includes(q)));
  const free = items.reduce((n, i) => n + i.available, 0);

  async function submit(payload) {
    await api("/borrow/requests", { method: "POST", body: JSON.stringify(payload) });
    notify("Borrow request submitted. IT will review it shortly.");
    reload(true); onSubmitted?.();
  }
  const pill = (id, text, count) => (
    <button key={id} type="button" onClick={() => setCategory(id)} aria-pressed={category === id}
      className={cn("inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition", category === id ? "border-brand bg-brand text-white shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50")}>
      {text}<span className={cn("rounded-full px-1.5 text-[11px] font-semibold tabular-nums", category === id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500")}>{count}</span>
    </button>
  );

  return (
    <div className="page-shell">
      <PageHeader eyebrow="RMBGH · Equipment" icon={PackageSearch} title="Borrow Equipment" description="Browse the IT equipment you can borrow, then send a request."
        meta={items.length > 0 && <span className="rounded-full border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">{free} of {items.reduce((n, i) => n + i.quantity, 0)} units available</span>}
        action={<Button variant="primary" onClick={() => setDialogItem({})} disabled={!items.some((i) => i.available > 0)} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-brand/15"><Package size={16} /> New borrow request</Button>} />

      <StickyBar>
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xs backdrop-blur">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative min-w-0 flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search equipment" placeholder="Search by name, category, or asset tag…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-10 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />
              {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}
            </label>
            <div className="flex items-center gap-2.5 px-1"><Switch id="only-free" checked={onlyFree} onCheckedChange={setOnlyFree} /><Label htmlFor="only-free" className="cursor-pointer whitespace-nowrap text-[13px] font-medium text-slate-600">Available only</Label></div>
          </div>
          {categories.length > 1 && <div role="group" aria-label="Categories" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5">{pill("all", "All", items.length)}{categories.map(([c, n]) => pill(c, c, n))}</div>}
        </div>
      </StickyBar>

      {loading ? <div className="mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} />)}</div> : filtered.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white"><EmptyState icon={PackageSearch} title={items.length ? "No equipment matches" : "No equipment is open for borrowing yet"} description={items.length ? "Try a different keyword or category, or turn off “Available only”." : "IT hasn't added any borrowable items. Check back later."} className="py-16" /></div>
      ) : (
        <>
          <p className="mt-5 text-sm text-slate-500">Showing <b className="font-semibold text-slate-700">{filtered.length}</b> of {items.length} item{items.length === 1 ? "" : "s"}</p>
          <div className="mt-3 grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{filtered.map((i) => <ItemCard key={i.id} item={i} onBorrow={setDialogItem} />)}</div>
        </>
      )}

      {dialogItem && <BorrowRequestDialog items={items} initialItemId={dialogItem.id} onClose={() => setDialogItem(null)} onSubmit={submit} />}
    </div>
  );
}
