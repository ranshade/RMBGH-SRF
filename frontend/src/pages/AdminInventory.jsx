import React, { useEffect, useMemo, useRef, useState } from "react";
import { Boxes, Building2, CheckCircle2, Download, Eye, Monitor, Pencil, Plus, Search, Trash2, Upload, Wrench, X } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/borrow";
import { ASSET_STATUSES, NO_DEPARTMENT } from "@/lib/inventory";
import { downloadInventoryExcel } from "@/lib/inventoryExcel";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InventoryAssetDialog } from "@/components/InventoryAssetDialog";
import { InventoryDetailsDialog } from "@/components/InventoryDetailsDialog";
import { InventoryImportDialog } from "@/components/InventoryImportDialog";
import { InventoryDeleteDepartmentDialog } from "@/components/InventoryDeleteDepartmentDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, pageRange } from "@/components/ui/pagination";

const NONE = NO_DEPARTMENT;
const COLUMNS = ["Description", "Property no.", "Serial no.", "OS", "Processor", "Memory", "Storage", "Year", "Type", "User", "Status", "Actions"]; // everything else is in the details modal
const PAGE_SIZES = [10, 25, 50, 100];
const dash = <span className="text-slate-400">—</span>;
const statusClass = (s) => s === "In use" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : s === "In storage" ? "border-sky-200 bg-sky-50 text-sky-700" : s === "Under repair" ? "border-amber-200 bg-amber-50 text-amber-700" : s === "Defective" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-neutral-200 bg-neutral-100 text-neutral-600";

/** Super Admin: the IT Department's units, grouped by department like the Excel inventory. */
export function AdminInventory({ notify }) {
  const { data: assets, setData, loading, reload } = useLoad("/admin/inventory", notify);
  const [dialog, setDialog] = useState(null); // { type: 'edit', asset? } | { type: 'view' | 'delete', asset } | { type: 'import' } | { type: 'deleteDept', name }
  const [exporting, setExporting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const tableTop = useRef(null);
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

  // Pagination: by unit, so a long department simply continues on the next page.
  const total = shown.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount);
  const from = total === 0 ? 0 : (current - 1) * pageSize;
  const to = Math.min(total, from + pageSize);
  useEffect(() => { setPage(1); }, [search, filters, pageSize]);
  const pageGroups = useMemo(() => {
    const out = []; let seen = 0;
    for (const g of groups) {
      const start = Math.max(0, from - seen), end = Math.min(g.items.length, to - seen);
      if (end > start) out.push({ name: g.name, units: g.units, items: g.items.slice(start, end), continued: start > 0 });
      seen += g.items.length;
    }
    return out;
  }, [groups, from, to]);
  const goTo = (n) => { setPage(Math.min(pageCount, Math.max(1, n))); tableTop.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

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
  // Bulk delete: every unit of one department, whatever the current search/filters show.
  const deptItems = (name) => assets.filter((a) => (a.department || NONE) === name);
  async function removeDepartment(name) {
    const res = await api("/admin/inventory/bulk-delete", { method: "POST", body: JSON.stringify({ department: name === NONE ? null : name }) });
    setData((prev) => prev.filter((a) => (a.department || NONE) !== name));
    setFilters((f) => (f.department === name ? { ...f, department: "" } : f));
    notify(`${res.deleted} record${res.deleted === 1 ? "" : "s"} deleted from ${name}.`);
  }
  async function exportExcel() {
    setExporting(true);
    try { await downloadInventoryExcel(assets); notify("Inventory exported to Excel."); }
    catch { notify("Could not create the Excel file.", "error"); }
    finally { setExporting(false); }
  }
  async function imported(res) {
    setDialog(null);
    notify(`${res.created} unit${res.created === 1 ? "" : "s"} imported${res.skipped?.length ? `, ${res.skipped.length} skipped` : ""}.`);
    await reload(true);
  }
  const filterSelect = (key, label, all, list) => (
    <Select value={filters[key] || "all"} onValueChange={setF(key)}><SelectTrigger aria-label={`Filter by ${label}`} className="h-11 rounded-xl border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{all}</SelectItem>{list.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
  );

  return (
    <div className="page-shell">
      <PageHeader icon={Boxes} title="IT Inventory" description="Computers and equipment held by the IT Department, grouped by department. Visible to Super Admin only."
        action={<div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={exportExcel} disabled={exporting || assets.length === 0} className="h-11 gap-2 rounded-xl px-4 font-semibold"><Download size={15} /> {exporting ? "Exporting…" : "Export Excel"}</Button>
          <Button variant="outline" onClick={() => setDialog({ type: "import" })} className="h-11 gap-2 rounded-xl px-4 font-semibold"><Upload size={15} /> Import Excel</Button>
          <Button variant="primary" onClick={() => setDialog({ type: "edit" })} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-brand/15"><Plus size={16} /> Add unit</Button>
        </div>} />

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

      <div ref={tableTop} className="scroll-mt-20" />
      <SectionCard flush className="mt-5 min-w-0" title="Units" description={`${assets.length} unit record${assets.length === 1 ? "" : "s"} in inventory`}>
        {groups.length === 0 ? <EmptyState icon={Boxes} title={loading ? "Loading…" : filtering ? "No units match your filters" : "No units yet"} description={loading ? undefined : filtering ? "Try a different search or clear the filters." : "Add the computers and equipment the IT Department holds to start the inventory."} className="py-16" /> : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">{COLUMNS.map((h) => <th key={h} className="whitespace-nowrap border-b border-neutral-200 bg-slate-50/80 px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              {pageGroups.map((g) => (
                <tbody key={g.name}>
                  <tr className="border-b border-sky-100 bg-sky-50/70">
                    <td colSpan={COLUMNS.length} className="px-4 py-2">
                      <div className="flex items-center justify-between gap-3">
                        <div><span className="font-bold uppercase tracking-wide text-slate-800">{g.name}</span>{g.continued && <span className="ml-2 text-xs font-medium normal-case text-slate-500">(continued)</span>}<span className="ml-3 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-200">{g.units} unit{g.units === 1 ? "" : "s"}</span></div>
                        <button type="button" onClick={() => setDialog({ type: "deleteDept", name: g.name })} title={`Delete all units in ${g.name}`} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"><Trash2 size={13} /> Delete department</button>
                      </div>
                    </td>
                  </tr>
                  {g.items.map((a) => (
                    <tr key={a.id} onClick={() => setDialog({ type: "view", asset: a })} className="cursor-pointer border-b border-neutral-100 hover:bg-sky-50/40">
                      <td className="px-4 py-3"><div className="font-semibold">{a.brand || a.name}</div>{a.brand_model && <div className="text-xs text-neutral-500">{a.brand_model}</div>}</td>
                      <td className="whitespace-nowrap px-4 py-3">{a.asset_tag ? <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600">{a.asset_tag}</span> : dash}</td>
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{a.serial_no || dash}</td>
                      <td className="px-4 py-3">{a.os || dash}</td>
                      <td className="min-w-[200px] px-4 py-3">{a.processor || dash}</td>
                      <td className="whitespace-nowrap px-4 py-3">{a.memory || dash}</td>
                      <td className="whitespace-nowrap px-4 py-3">{a.storage || dash}</td>
                      <td className="px-4 py-3 tabular-nums">{a.year || dash}</td>
                      <td className="whitespace-nowrap px-4 py-3">{a.category}</td>
                      <td className="min-w-[140px] px-4 py-3">{a.assigned_to || dash}</td>
                      <td className="px-4 py-3"><Badge className={statusClass(a.status)}>{a.status}</Badge></td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}><div className="flex items-center gap-1.5">
                        <button onClick={() => setDialog({ type: "view", asset: a })} aria-label={`View ${a.name}`} title="View all details" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"><Eye size={14} /></button>
                        <button onClick={() => setDialog({ type: "edit", asset: a })} aria-label={`Edit ${a.name}`} title="Edit unit" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"><Pencil size={14} /></button>
                        <button onClick={() => setDialog({ type: "delete", asset: a })} aria-label={`Delete ${a.name}`} title="Delete unit" className="grid h-8 w-8 place-items-center rounded-lg border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50"><Trash2 size={14} /></button>
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
          <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
              <span>Showing <b className="font-semibold text-slate-700">{from + 1}–{to}</b> of <b className="font-semibold text-slate-700">{total}</b> unit{total === 1 ? "" : "s"}</span>
              <label className="flex items-center gap-2">Rows per page
                <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
                  <SelectTrigger aria-label="Rows per page" className="h-9 w-[76px] rounded-md border-slate-200 bg-white text-slate-700"><SelectValue /></SelectTrigger>
                  <SelectContent>{PAGE_SIZES.map((n) => <SelectItem key={n} value={String(n)}>{n}</SelectItem>)}</SelectContent>
                </Select>
              </label>
            </div>
            {pageCount > 1 && (
              <Pagination className="mx-0 w-auto justify-start lg:justify-end">
                <PaginationContent>
                  <PaginationItem><PaginationPrevious onClick={() => goTo(current - 1)} disabled={current === 1} /></PaginationItem>
                  {pageRange(current, pageCount).map((p) => typeof p === "string"
                    ? <PaginationItem key={p}><PaginationEllipsis /></PaginationItem>
                    : <PaginationItem key={p}><PaginationLink isActive={p === current} aria-label={`Go to page ${p}`} onClick={() => goTo(p)}>{p}</PaginationLink></PaginationItem>)}
                  <PaginationItem><PaginationNext onClick={() => goTo(current + 1)} disabled={current === pageCount} /></PaginationItem>
                </PaginationContent>
              </Pagination>
            )}
          </div>
          </>
        )}
      </SectionCard>

      {dialog?.type === "view" && <InventoryDetailsDialog asset={dialog.asset} onClose={() => setDialog(null)} onEdit={() => setDialog({ type: "edit", asset: dialog.asset })} onDelete={() => setDialog({ type: "delete", asset: dialog.asset })} />}
      {dialog?.type === "deleteDept" && <InventoryDeleteDepartmentDialog department={dialog.name} items={deptItems(dialog.name)} onClose={() => setDialog(null)} onConfirm={() => removeDepartment(dialog.name)} />}
      {dialog?.type === "import" && <InventoryImportDialog onClose={() => setDialog(null)} onDone={imported} />}
      {dialog?.type === "edit" && <InventoryAssetDialog asset={dialog.asset} assets={assets} onClose={() => setDialog(null)} onSave={save} />}
      {dialog?.type === "delete" && <ConfirmDialog destructive title="Delete unit" confirmLabel="Delete unit" busyLabel="Deleting…" description={<>Permanently delete <b className="font-semibold text-slate-700">{dialog.asset.name}</b>{dialog.asset.assigned_to ? <> (used by {dialog.asset.assigned_to})</> : null} from the inventory? If it is just retired, set its status to Disposed instead.</>} onConfirm={() => remove(dialog.asset)} onClose={() => setDialog(null)} />}
    </div>
  );
}
