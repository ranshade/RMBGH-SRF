import React, { useMemo, useState } from "react";
import { Boxes, Building2, CheckCircle2, Monitor, Pencil, Plus, Search, Trash2, Wrench, X } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/borrow";
import { ASSET_STATUSES, isUps } from "@/lib/inventory";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InventoryAssetDialog } from "@/components/InventoryAssetDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";

const NONE = "No department";
const COLUMNS = ["Description", "Property no.", "Serial no.", "OS", "Processor", "Memory", "Storage", "Year", "Type", "Connection", "Power supply", "User", "Remarks", "Status", "Actions"];
const dash = <span className="text-slate-400">—</span>;
const statusClass = (s) => s === "In use" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : s === "In storage" ? "border-sky-200 bg-sky-50 text-sky-700" : s === "Under repair" ? "border-amber-200 bg-amber-50 text-amber-700" : s === "Defective" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-neutral-200 bg-neutral-100 text-neutral-600";

/** Super Admin: the IT Department's units, grouped by department like the Excel inventory. */
export function AdminInventory({ notify }) {
  const { data: assets, setData, loading, reload } = useLoad("/admin/inventory", notify);
  const [dialog, setDialog] = useState(null); // { type: 'edit', asset? } | { type: 'delete', asset }
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ department: "", status: "", category: "" });

  const distinct = (key) => [...new Set(assets.map((a) => a[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const departments = useMemo(() => distinct("department"), [assets]);
  const types = useMemo(() => distinct("category"), [assets]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => (!filters.department || (a.department || NONE) === filters.department) && (!filters.status || a.status === filters.status) && (!filters.category || a.category === filters.category)
      && (!q || [a.department, a.name, a.category, a.brand, a.brand_model, a.asset_tag, a.serial_no, a.os, a.processor, a.assigned_to, a.ups_serial_no, a.ups_description, a.remarks].some((v) => (v || "").toLowerCase().includes(q))));
  }, [assets, search, filters]);

  // One group per department (like the merged cell in the sheet), with its unit count.
  const groups = useMemo(() => {
    const map = new Map();
    for (const a of shown) { const key = a.department || NONE; if (!map.has(key)) map.set(key, []); map.get(key).push(a); }
    return [...map.entries()].sort(([a], [b]) => (a === NONE) - (b === NONE) || a.localeCompare(b)).map(([name, items]) => ({ name, items, units: items.reduce((n, a) => n + a.quantity, 0) }));
  }, [shown]);

  const units = (list) => list.reduce((n, a) => n + a.quantity, 0);
  const count = (s) => units(assets.filter((a) => a.status === s));
  const live = assets.filter((a) => a.status !== "Disposed");
  const filtering = search || filters.department || filters.status || filters.category;
  const setF = (k) => (v) => setFilters((f) => ({ ...f, [k]: v === "all" ? "" : v }));

  async function save(payload, asset) {
    if (asset) { await api(`/admin/inventory/${asset.id}`, { method: "PATCH", body: JSON.stringify(payload) }); notify("Unit updated."); }
    else { await api("/admin/inventory", { method: "POST", body: JSON.stringify(payload) }); notify("Unit added."); }
    await reload(true);
  }
  async function remove(asset) {
    await api(`/admin/inventory/${asset.id}`, { method: "DELETE" });
    setData((prev) => prev.filter((a) => a.id !== asset.id));
    notify("Unit deleted.");
  }
  const filterSelect = (key, label, all, list) => (
    <Select value={filters[key] || "all"} onValueChange={setF(key)}><SelectTrigger aria-label={`Filter by ${label}`} className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{all}</SelectItem>{list.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
  );

  return (
    <div className="page-shell">
      <PageHeader icon={Boxes} title="IT Inventory" description="Computers and equipment held by the IT Department, grouped by department. Visible to Super Admin only."
        action={<Button variant="primary" onClick={() => setDialog({ type: "edit" })} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-brand/15"><Plus size={16} /> Add unit</Button>} />

      <StatGrid className="mt-5">
        <StatCard label="Total units" value={units(live)} icon={Monitor} tone="sky" hint="Excludes disposed" />
        <StatCard label="Departments" value={departments.length} icon={Building2} tone="slate" />
        <StatCard label="In use" value={count("In use")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Repair / defective" value={count("Under repair") + count("Defective")} icon={Wrench} tone="amber" />
      </StatGrid>

      <SectionCard className="mt-5" title="Find units" description="Search by department, brand, property no., serial no., user, and more." action={<span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{shown.length} results</span>}>
        <div className="grid gap-2.5 lg:grid-cols-[minmax(240px,1.6fr)_repeat(3,minmax(140px,.7fr))]">
          <label className="relative min-w-0"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search units…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}</label>
          {filterSelect("department", "department", "All Departments", assets.some((a) => !a.department) ? [...departments, NONE] : departments)}
          {filterSelect("category", "type", "All Types", types)}
          {filterSelect("status", "status", "All Statuses", ASSET_STATUSES)}
        </div>
      </SectionCard>

      <SectionCard flush className="mt-5" title="Units" description={`${assets.length} unit record${assets.length === 1 ? "" : "s"} in inventory`}>
        {groups.length === 0 ? <EmptyState icon={Boxes} title={loading ? "Loading…" : filtering ? "No units match your filters" : "No units yet"} description={loading ? undefined : filtering ? "Try a different search or clear the filters." : "Add the computers and equipment the IT Department holds to start the inventory."} className="py-16" /> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1700px] text-left text-sm">
              <thead><tr className="border-b border-neutral-200 bg-slate-50/80 text-[11px] uppercase tracking-wider text-slate-500">{COLUMNS.map((h) => <th key={h} className="whitespace-nowrap px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              {groups.map((g) => (
                <tbody key={g.name}>
                  <tr className="border-b border-sky-100 bg-sky-50/70">
                    <td colSpan={COLUMNS.length} className="px-4 py-2.5"><span className="font-bold uppercase tracking-wide text-slate-800">{g.name}</span><span className="ml-3 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">{g.units} unit{g.units === 1 ? "" : "s"}</span></td>
                  </tr>
                  {g.items.map((a) => (
                    <tr key={a.id} className="border-b border-neutral-100 hover:bg-sky-50/30">
                      <td className="px-4 py-3"><div className="font-semibold">{a.brand || a.name}</div>{a.brand_model && <div className="text-xs text-neutral-500">{a.brand_model}</div>}</td>
                      <td className="whitespace-nowrap px-4 py-3">{a.asset_tag ? <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600">{a.asset_tag}</span> : dash}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{a.serial_no || dash}</td>
                      <td className="px-4 py-3">{a.os || dash}</td>
                      <td className="min-w-[200px] px-4 py-3">{a.processor || dash}</td>
                      <td className="whitespace-nowrap px-4 py-3">{a.memory || dash}</td>
                      <td className="whitespace-nowrap px-4 py-3">{a.storage || dash}</td>
                      <td className="px-4 py-3 tabular-nums">{a.year || dash}</td>
                      <td className="whitespace-nowrap px-4 py-3">{a.category}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-semibold">{a.connection || dash}</td>
                      <td className="px-4 py-3">{a.power_supply ? <><div className="font-semibold">{a.power_supply}</div>{isUps(a.power_supply) && (a.ups_serial_no || a.ups_description) && <div className="text-xs text-neutral-500">{[a.ups_description, a.ups_serial_no && `S/N ${a.ups_serial_no}`].filter(Boolean).join(" · ")}</div>}</> : dash}</td>
                      <td className="min-w-[140px] px-4 py-3">{a.assigned_to || dash}</td>
                      <td className="min-w-[140px] px-4 py-3 text-neutral-600">{a.remarks || dash}</td>
                      <td className="px-4 py-3"><Badge className={statusClass(a.status)}>{a.status}</Badge></td>
                      <td className="px-4 py-3"><div className="flex items-center gap-1.5">
                        <button onClick={() => setDialog({ type: "edit", asset: a })} aria-label={`Edit ${a.name}`} title="Edit unit" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"><Pencil size={14} /></button>
                        <button onClick={() => setDialog({ type: "delete", asset: a })} aria-label={`Delete ${a.name}`} title="Delete unit" className="grid h-8 w-8 place-items-center rounded-lg border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50"><Trash2 size={14} /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        )}
      </SectionCard>

      {dialog?.type === "edit" && <InventoryAssetDialog asset={dialog.asset} assets={assets} onClose={() => setDialog(null)} onSave={save} />}
      {dialog?.type === "delete" && <ConfirmDialog destructive title="Delete unit" confirmLabel="Delete unit" busyLabel="Deleting…" description={<>Permanently delete <b className="font-semibold text-slate-700">{dialog.asset.name}</b>{dialog.asset.assigned_to ? <> (used by {dialog.asset.assigned_to})</> : null} from the inventory? If it is just retired, set its status to Disposed instead.</>} onConfirm={() => remove(dialog.asset)} onClose={() => setDialog(null)} />}
    </div>
  );
}
