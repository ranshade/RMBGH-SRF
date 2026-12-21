import React, { useMemo, useState } from "react";
import { Package, PackageSearch, Search, X } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/borrow";
import { PageHeader } from "@/components/PageHeader";
import { StickyBar } from "@/components/StickyBar";
import { SectionCard } from "@/components/SectionCard";
import { FilterSelect } from "@/components/FilterSelect";
import { EmptyState } from "@/components/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BorrowRequestDialog } from "@/components/BorrowRequestDialog";
import { cn } from "@/lib/utils";

function ItemCard({ item, onBorrow }) {
  const out = item.available < 1;
  return (
    <Card className="transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <CardContent className="flex h-full flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sky-50 text-sky-700"><Package size={18} /></span>
          <span className={cn("rounded-full border px-2.5 py-0.5 text-[11px] font-semibold", out ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700")}>{out ? "Unavailable" : `${item.available} of ${item.quantity} available`}</span>
        </div>
        <h3 className="mt-3 text-sm font-semibold text-slate-900">{item.name}</h3>
        <div className="mt-0.5 text-xs text-slate-500">{item.category}{item.asset_tag ? ` · ${item.asset_tag}` : ""}</div>
        {item.description && <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-600">{item.description}</p>}
        <Button variant="primary" disabled={out} onClick={() => onBorrow(item)} className="mt-4 w-full">{out ? "Currently unavailable" : "Borrow"}</Button>
      </CardContent>
    </Card>
  );
}

export function BorrowCatalog({ notify, onSubmitted }) {
  const { data: items, loading, reload } = useLoad("/borrow/items", notify);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [dialogItem, setDialogItem] = useState(null); // null = closed, {} = open without a preselected item

  const categories = useMemo(() => [...new Set(items.map((i) => i.category))].sort(), [items]);
  const filtered = items.filter((i) => (category === "all" || i.category === category) && `${i.name} ${i.category} ${i.asset_tag || ""} ${i.description || ""}`.toLowerCase().includes(query.trim().toLowerCase()));

  async function submit(payload) {
    await api("/borrow/requests", { method: "POST", body: JSON.stringify(payload) });
    notify("Borrow request submitted. IT will review it shortly.");
    reload(true); onSubmitted?.();
  }

  return (
    <div className="page-shell">
      <PageHeader eyebrow="RMBGH · Equipment" icon={PackageSearch} title="Borrow Equipment" description="Browse available IT equipment and request to borrow it."
        action={<Button variant="primary" onClick={() => setDialogItem({})} disabled={!items.some((i) => i.available > 0)} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-brand/15"><Package size={16} /> New borrow request</Button>} />

      <StickyBar>
      <SectionCard headerClassName="md:hidden" title="Find equipment" description="Search by name, category, or asset tag.">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search equipment" placeholder="Search equipment…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />
            {query && <button type="button" onClick={() => setQuery("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><X size={14} /></button>}
          </label>
          <FilterSelect value={category} onValueChange={setCategory} aria-label="Filter by category" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700 sm:w-52" options={[{ value: "all", label: "All categories" }, ...categories.map((c) => ({ value: c, label: c }))]} />
        </div>
      </SectionCard>
      </StickyBar>

      {loading ? <p className="mt-8 text-center text-sm text-slate-500">Loading equipment…</p> : filtered.length === 0 ? (
        <SectionCard flush className="mt-5"><EmptyState icon={PackageSearch} title={items.length ? "No equipment matches your search" : "No equipment is open for borrowing yet"} description={items.length ? "Try a different keyword or category." : "IT hasn't added any borrowable items. Check back later."} className="py-16" /></SectionCard>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{filtered.map((i) => <ItemCard key={i.id} item={i} onBorrow={setDialogItem} />)}</div>
      )}

      {dialogItem && <BorrowRequestDialog items={items} initialItemId={dialogItem.id} onClose={() => setDialogItem(null)} onSubmit={submit} />}
    </div>
  );
}
