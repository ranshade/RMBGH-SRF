import React, { useMemo, useState } from "react";
import { Boxes, CheckCircle2, Package, Pencil, Plus, Search, Trash2, Wrench, X } from "lucide-react";
import { api } from "@/lib/api";
import { fmtDay, useLoad } from "@/lib/borrow";
import { ASSET_STATUSES } from "@/lib/inventory";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InventoryAssetDialog } from "@/components/InventoryAssetDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";

/** Super Admin: every asset held by the IT Department. */
export function AdminInventory({ notify }) {
  const { data: assets, setData, loading, reload } = useLoad("/admin/inventory", notify);
  const [dialog, setDialog] = useState(null); // { type: 'edit', asset? } | { type: 'delete', asset }
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");

  const categories = useMemo(() => [...new Set(assets.map((a) => a.category))].sort(), [assets]);
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => (!status || a.status === status) && (!category || a.category === category)
      && (!q || [a.name, a.category, a.brand_model, a.serial_no, a.asset_tag, a.location, a.assigned_to].some((v) => (v || "").toLowerCase().includes(q))));
  }, [assets, search, status, category]);

  const units = (list) => list.reduce((n, a) => n + a.quantity, 0);
  const live = assets.filter((a) => a.status !== "Disposed");
  const count = (s) => units(assets.filter((a) => a.status === s));

  async function save(payload, asset) {
    if (asset) { await api(`/admin/inventory/${asset.id}`, { method: "PATCH", body: JSON.stringify(payload) }); notify("Asset updated."); }
    else { await api("/admin/inventory", { method: "POST", body: JSON.stringify(payload) }); notify("Asset added."); }
    await reload(true);
  }
  async function remove(asset) {
    await api(`/admin/inventory/${asset.id}`, { method: "DELETE" });
    setData((prev) => prev.filter((a) => a.id !== asset.id));
    notify("Asset deleted.");
  }
  const filtering = search || status || category;

  return (
    <div className="page-shell">
      <PageHeader icon={Boxes} title="IT Inventory" description="Assets held by the IT Department. Visible to Super Admin only."
        action={<Button variant="primary" onClick={() => setDialog({ type: "edit" })} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-brand/15"><Plus size={16} /> Add asset</Button>} />

      <StatGrid className="mt-5">
        <StatCard label="Total assets (units)" value={units(live)} icon={Package} tone="sky" hint="Excludes disposed" />
        <StatCard label="In use" value={count("In use")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="In storage" value={count("In storage")} icon={Boxes} tone="slate" />
        <StatCard label="Repair / defective" value={count("Under repair") + count("Defective")} icon={Wrench} tone="amber" />
      </StatGrid>

      <SectionCard className="mt-5" title="Find assets" description="Search by name, serial no., asset tag, location, or holder." action={<span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{shown.length} results</span>}>
        <div className="grid gap-2.5 lg:grid-cols-[minmax(240px,1.6fr)_minmax(150px,.7fr)_minmax(150px,.7fr)]">
          <label className="relative min-w-0"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search assets…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}</label>
          <Select value={status || "all"} onValueChange={(v) => setStatus(v === "all" ? "" : v)}><SelectTrigger aria-label="Filter by status" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Statuses</SelectItem>{ASSET_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
          <Select value={category || "all"} onValueChange={(v) => setCategory(v === "all" ? "" : v)}><SelectTrigger aria-label="Filter by category" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All Categories</SelectItem>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
        </div>
      </SectionCard>

      <SectionCard flush className="mt-5" title="Assets" description={`${assets.length} asset record${assets.length === 1 ? "" : "s"} in inventory`}>
        {shown.length === 0 ? <EmptyState icon={Boxes} title={loading ? "Loading…" : filtering ? "No assets match your filters" : "No assets yet"} description={loading ? undefined : filtering ? "Try a different search or clear the filters." : "Add the equipment the IT Department holds to start the inventory."} className="py-16" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead><tr className="border-b border-neutral-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">{["Asset", "Asset tag / Serial", "Qty", "Status", "Location / Held by", "Acquired", "Actions"].map((h) => <th key={h} className="px-5 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>{shown.map((a) => (
                <tr key={a.id} className="border-b border-neutral-100 last:border-b-0 hover:bg-sky-50/30">
                  <td className="px-5 py-3.5"><div className="font-medium">{a.name}</div><div className="text-xs text-neutral-500">{[a.category, a.brand_model].filter(Boolean).join(" · ")}</div></td>
                  <td className="px-5 py-3.5">{a.asset_tag ? <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600">{a.asset_tag}</span> : <span className="text-slate-400">—</span>}{a.serial_no && <div className="mt-1 font-mono text-[11px] text-neutral-500">S/N {a.serial_no}</div>}</td>
                  <td className="px-5 py-3.5 font-semibold tabular-nums">{a.quantity}</td>
                  <td className="px-5 py-3.5"><Badge className={a.status === "In use" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : a.status === "In storage" ? "border-sky-200 bg-sky-50 text-sky-700" : a.status === "Under repair" ? "border-amber-200 bg-amber-50 text-amber-700" : a.status === "Defective" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-neutral-200 bg-neutral-100 text-neutral-600"}>{a.status}</Badge></td>
                  <td className="px-5 py-3.5"><div>{a.location || <span className="text-slate-400">—</span>}</div>{a.assigned_to && <div className="text-xs text-neutral-500">{a.assigned_to}</div>}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-neutral-600">{fmtDay(a.date_acquired)}</td>
                  <td className="px-5 py-3.5"><div className="flex items-center gap-1.5">
                    <button onClick={() => setDialog({ type: "edit", asset: a })} aria-label={`Edit ${a.name}`} title="Edit asset" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"><Pencil size={14} /></button>
                    <button onClick={() => setDialog({ type: "delete", asset: a })} aria-label={`Delete ${a.name}`} title="Delete asset" className="grid h-8 w-8 place-items-center rounded-lg border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50"><Trash2 size={14} /></button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {dialog?.type === "edit" && <InventoryAssetDialog asset={dialog.asset} onClose={() => setDialog(null)} onSave={save} />}
      {dialog?.type === "delete" && <ConfirmDialog destructive title="Delete asset" confirmLabel="Delete asset" busyLabel="Deleting…" description={<>Permanently delete <b className="font-semibold text-slate-700">{dialog.asset.name}</b> from the inventory? If it is just retired, set its status to Disposed instead.</>} onConfirm={() => remove(dialog.asset)} onClose={() => setDialog(null)} />}
    </div>
  );
}
