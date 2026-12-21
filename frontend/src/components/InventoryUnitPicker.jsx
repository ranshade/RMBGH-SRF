import React, { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { pmInfo, PM_STYLE, pmText } from "@/lib/inventory";
import { Badge } from "@/components/ui/badge";

/** Pick the unit a new PM report is for. */
export function InventoryUnitPicker({ assets, onPick, onClose }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return assets.filter((a) => a.status !== "Disposed" && (!t || [a.department, a.name, a.category, a.brand, a.brand_model, a.asset_tag, a.serial_no, a.assigned_to].some((v) => (v || "").toLowerCase().includes(t)))).slice(0, 40);
  }, [assets, q]);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby="pick-desc" className="flex max-h-[85vh] max-w-lg flex-col gap-3">
        <DialogHeader><DialogTitle>New PM report</DialogTitle><DialogDescription id="pick-desc">Choose the unit that was serviced.</DialogDescription></DialogHeader>
        <label className="relative block"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by department, brand, property no., serial no., user…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-3 text-sm outline-none focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" /></label>
        <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
          {list.length === 0 ? <li className="px-4 py-6 text-center text-sm text-slate-400">No units match.</li> : list.map((a) => { const i = pmInfo(a); return (
            <li key={a.id}><button type="button" onClick={() => onPick(a)} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition hover:bg-sky-50/60">
              <span className="min-w-0"><span className="block truncate text-sm font-semibold">{a.brand || a.name} <span className="font-normal text-slate-500">{a.brand_model}</span></span><span className="block truncate text-xs text-slate-500">{[a.department, a.category, a.asset_tag, a.assigned_to].filter(Boolean).join(" · ")}</span></span>
              <Badge className={PM_STYLE[i.state]}>{pmText(i)}</Badge></button></li>); })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
