import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, BatteryCharging, Boxes, Building2, Camera, CheckCircle2, Cpu, Download, HardDrive, Headphones, Keyboard, Laptop, Monitor, Mouse, Network, Pencil, Plus, Printer, Projector, Router, ScanLine, Search, Server, Smartphone, Tablet, Trash2, Tv, Upload, Wrench, X } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/borrow";
import { ASSET_STATUSES, NO_DEPARTMENT, PM_STYLE, categoryList, pmInfo, pmText, sameCategory } from "@/lib/inventory";
import { downloadInventoryExcel } from "@/lib/inventoryExcel";
import { PageHeader } from "@/components/PageHeader";
import { StickyBar } from "@/components/StickyBar";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { InventoryCategoryDialog } from "@/components/InventoryCategoryDialog";
import { InventoryAssetDialog } from "@/components/InventoryAssetDialog";
import { InventoryDetailsDialog } from "@/components/InventoryDetailsDialog";
import { FilterSelect } from "@/components/FilterSelect";
import { InventoryPmReportDialog } from "@/components/InventoryPmReportDialog";
import { InventoryPmReportViewer } from "@/components/InventoryPmReportViewer";
import { InventoryImportDialog } from "@/components/InventoryImportDialog";
import { InventoryDeleteDepartmentDialog } from "@/components/InventoryDeleteDepartmentDialog";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious, pageRange } from "@/components/ui/pagination";

const NONE = NO_DEPARTMENT;
const COLUMNS = ["Description", "Property no.", "Serial no.", "OS", "Processor", "Memory", "Storage", "Year", "Type", "User", "PM", "Status", "Actions"]; // everything else is in the details modal
const PAGE_SIZES = [25, 50, 75, 100];
// Category card visuals: icon + short blurb by name (case-insensitive); unknown/custom categories get the generic box icon.
const CATEGORY_LOOK = {
  pc: { icon: Monitor, blurb: "Desktop computers" },
  laptop: { icon: Laptop, blurb: "Portable computers" },
  printer: { icon: Printer, blurb: "Printers & multifunction units" },
  mouse: { icon: Mouse, blurb: "Pointing devices" },
  keyboard: { icon: Keyboard, blurb: "Input devices" },
  monitor: { icon: Tv, blurb: "Displays & screens" },
  ups: { icon: BatteryCharging, blurb: "Power backup units" },
  router: { icon: Router, blurb: "Routers & access points" },
  switch: { icon: Network, blurb: "Network switches" },
  server: { icon: Server, blurb: "Servers" },
  scanner: { icon: ScanLine, blurb: "Document scanners" },
  projector: { icon: Projector, blurb: "Projectors" },
  tablet: { icon: Tablet, blurb: "Tablets" },
  phone: { icon: Smartphone, blurb: "Phones" },
  camera: { icon: Camera, blurb: "Cameras" },
  headset: { icon: Headphones, blurb: "Headsets" },
  "hard drive": { icon: HardDrive, blurb: "Storage devices" },
  cpu: { icon: Cpu, blurb: "Processors & parts" },
};
const CATEGORY_TONES = [ // full class names so Tailwind keeps them
  { bg: "from-sky-50 to-sky-100", icon: "text-sky-600", chip: "bg-sky-600" },
  { bg: "from-violet-50 to-violet-100", icon: "text-violet-600", chip: "bg-violet-600" },
  { bg: "from-emerald-50 to-emerald-100", icon: "text-emerald-600", chip: "bg-emerald-600" },
  { bg: "from-amber-50 to-amber-100", icon: "text-amber-600", chip: "bg-amber-600" },
  { bg: "from-rose-50 to-rose-100", icon: "text-rose-600", chip: "bg-rose-600" },
  { bg: "from-indigo-50 to-indigo-100", icon: "text-indigo-600", chip: "bg-indigo-600" },
];
const dash = <span className="text-slate-400">—</span>;
const statusClass = (s) => s === "In use" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : s === "In storage" ? "border-sky-200 bg-sky-50 text-sky-700" : s === "Under repair" ? "border-amber-200 bg-amber-50 text-amber-700" : s === "Defective" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-neutral-200 bg-neutral-100 text-neutral-600";

/** Super Admin: the IT Department's units, sorted by department. */
/** canEdit = Asset Management "edit" access; canLogPm = Preventive Maintenance "edit" access (logging PM from a unit's details). Without them the page is view-only. */
export function AdminInventory({ notify, canEdit = true, canLogPm = true }) {
  const { data: assets, setData, loading, reload } = useLoad("/admin/inventory", notify);
  const { data: savedCategories, reload: reloadCategories } = useLoad("/admin/inventory/categories", notify);
  const [dialog, setDialog] = useState(null); // { type: 'edit', asset? } | { type: 'view' | 'delete', asset } | { type: 'import' } | { type: 'deleteDept', name }
  const [exporting, setExporting] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [showAll, setShowAll] = useState(false);
  const tableTop = useRef(null);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ department: "", status: "", category: "" });

  const distinct = (key) => [...new Set(assets.map((a) => a[key]).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const departments = useMemo(() => distinct("department"), [assets]);
  const types = useMemo(() => categoryList(savedCategories, assets), [savedCategories, assets]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => (!filters.department || (a.department || NONE) === filters.department) && (!filters.status || a.status === filters.status) && (!filters.category || sameCategory(a.category, filters.category))
      && (!q || [a.department, a.name, a.category, a.brand, a.brand_model, a.asset_tag, a.serial_no, a.os, a.processor, a.assigned_to, a.ups_serial_no, a.ups_description, a.remarks].some((v) => (v || "").toLowerCase().includes(q))));
  }, [assets, search, filters]);

  const sorted = useMemo(() => [...shown].sort((a, b) => !a.department - !b.department || (a.department || "").localeCompare(b.department || "")), [shown]);

  // Pagination
  const total = shown.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount);
  const from = total === 0 ? 0 : (current - 1) * pageSize;
  const to = Math.min(total, from + pageSize);
  useEffect(() => { setPage(1); }, [search, filters, pageSize, showAll]);
  const pageItems = sorted.slice(from, to);
  const goTo = (n) => { setPage(Math.min(pageCount, Math.max(1, n))); tableTop.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };

  const units = (list) => list.reduce((n, a) => n + a.quantity, 0);
  const count = (s) => units(assets.filter((a) => a.status === s));
  const live = assets.filter((a) => a.status !== "Disposed");
  const filtering = search || filters.department || filters.status || filters.category;
  // Landing page = categories only. Search and filters live inside a category (or "View all units"), so they never mix categories.
  const browsing = !filters.category && !showAll;
  const categories = types.map((name, i) => {
    const mine = live.filter((a) => sameCategory(a.category, name));
    const look = CATEGORY_LOOK[name.trim().toLowerCase()] || { icon: Boxes, blurb: "Custom category" };
    return { name, units: units(mine), inUse: units(mine.filter((a) => a.status === "In use")), issues: units(mine.filter((a) => a.status === "Under repair" || a.status === "Defective")), tone: CATEGORY_TONES[i % CATEGORY_TONES.length], ...look };
  });
  const openCategory = (name) => { setSearch(""); setFilters({ department: "", status: "", category: name }); setShowAll(false); };
  const backToCategories = () => { setSearch(""); setFilters({ department: "", status: "", category: "" }); setShowAll(false); };
  // Only show columns that have data here, so a printer or mouse list has no empty OS or Processor columns.
  const has = (key) => shown.some((a) => a[key]);
  const visible = { "Property no.": has("asset_tag"), "Serial no.": has("serial_no"), OS: has("os"), Processor: has("processor"), Memory: has("memory"), Storage: has("storage"), Year: has("year"), Type: !filters.category, User: has("assigned_to") };
  const columns = COLUMNS.filter((h) => visible[h] !== false && (canEdit || h !== "Actions"));
  const setF = (k) => (v) => setFilters((f) => ({ ...f, [k]: v === "all" ? "" : v }));

  async function save(payload, asset) {
    if (asset) { await api(`/admin/inventory/${asset.id}`, { method: "PATCH", body: JSON.stringify(payload) }); notify("Unit updated."); }
    else { await api("/admin/inventory", { method: "POST", body: JSON.stringify(payload) }); notify("Unit added."); }
    await reload(true);
  }
  async function addCategory(name) {
    await api("/admin/inventory/categories", { method: "POST", body: JSON.stringify({ name }) });
    notify("Category added.");
    await reloadCategories(true);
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
    try { await downloadInventoryExcel(assets, savedCategories); notify("Inventory exported to Excel."); }
    catch { notify("Could not create the Excel file.", "error"); }
    finally { setExporting(false); }
  }
  async function imported(res) {
    setDialog(null);
    notify(`${res.created} unit${res.created === 1 ? "" : "s"} imported${res.skipped?.length ? `, ${res.skipped.length} skipped` : ""}.`);
    await reload(true);
  }
  const filterSelect = (key, label, all, list) => (
    <FilterSelect value={filters[key] || "all"} onValueChange={setF(key)} aria-label={`Filter by ${label}`} className="h-11 rounded-xl border-slate-200 bg-white text-slate-700" options={[{ value: "all", label: all }, ...list.map((s) => ({ value: s, label: s }))]} />
  );

  return (
    <div className="page-shell">
      <PageHeader icon={Boxes} title="Asset Management" description="Computers and equipment held by the IT Department. Visible to Super Admin only."
        action={<div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={exportExcel} disabled={exporting || assets.length === 0} className="h-11 gap-2 rounded-xl px-4 font-semibold"><Download size={15} /> {exporting ? "Exporting…" : "Export Excel"}</Button>
          {canEdit && <Button variant="outline" onClick={() => setDialog({ type: "import" })} className="h-11 gap-2 rounded-xl px-4 font-semibold"><Upload size={15} /> Import Excel</Button>}
          {canEdit && <Button variant="primary" onClick={() => setDialog({ type: "edit" })} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-brand/15"><Plus size={16} /> Add unit</Button>}
        </div>} />

      <StatGrid className="mt-5">
        <StatCard label="Total units" value={units(live)} icon={Monitor} tone="sky" hint="Excludes disposed" />
        <StatCard label="Departments" value={departments.length} icon={Building2} tone="slate" />
        <StatCard label="In use" value={count("In use")} icon={CheckCircle2} tone="emerald" />
        <StatCard label="Repair / defective" value={count("Under repair") + count("Defective")} icon={Wrench} tone="amber" />
      </StatGrid>

      {!browsing && (
      <StickyBar>
      <SectionCard headerClassName="md:hidden" title={filters.category ? `Find in ${filters.category}` : "Find units"} description="Search by department, brand, property no., serial no., user, and more." action={<span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700">{shown.length} results</span>}>
        <div className={`grid gap-2.5 ${filters.category ? "lg:grid-cols-[minmax(240px,1.6fr)_repeat(2,minmax(140px,.7fr))]" : "lg:grid-cols-[minmax(240px,1.6fr)_repeat(3,minmax(140px,.7fr))]"}`}>
          <label className="relative min-w-0"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={filters.category ? `Search ${filters.category.toLowerCase()} units…` : "Search all units…"} className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}</label>
          {filterSelect("department", "department", "All Departments", assets.some((a) => !a.department) ? [...departments, NONE] : departments)}
          {!filters.category && filterSelect("category", "type", "All Types", types)}
          {filterSelect("status", "status", "All Statuses", ASSET_STATUSES)}
        </div>
      </SectionCard>
      </StickyBar>
      )}

      <div ref={tableTop} className="scroll-mt-64" />
      {browsing ? (
        <SectionCard className="mt-5" title="Categories" description="Pick a category to see its units"
          action={<div className="flex flex-wrap gap-2">
            {canEdit && <Button variant="outline" size="sm" onClick={() => setDialog({ type: "category" })} className="gap-1.5 rounded-lg"><Plus size={13} /> Add category</Button>}
            <Button variant="outline" size="sm" onClick={() => setShowAll(true)} className="rounded-lg">View all units</Button>
          </div>}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {categories.map((c) => {
              const Icon = c.icon;
              return (
                <button key={c.name} type="button" onClick={() => openCategory(c.name)} className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-sky-400">
                  <div className={`relative grid h-40 place-items-center bg-gradient-to-br ${c.tone.bg}`}>
                    <Icon size={64} strokeWidth={1.4} className={`${c.tone.icon} transition group-hover:scale-110`} />
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-white/90 px-2.5 py-1.5 text-sm font-semibold text-slate-800 shadow-sm"><span className={`h-2 w-2 rounded-full ${c.tone.chip}`} />{c.units} unit{c.units === 1 ? "" : "s"}</span>
                    <span className="absolute bottom-3 right-3 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-600 shadow-sm transition group-hover:bg-slate-900 group-hover:text-white"><ArrowUpRight size={15} /></span>
                  </div>
                  <div className="px-4 py-3.5">
                    <div className="truncate font-semibold uppercase tracking-wide text-slate-800">{c.name}</div>
                    <div className="mt-0.5 truncate text-sm text-slate-500">{c.blurb}</div>
                    <div className="mt-1 text-sm"><b className="font-semibold text-emerald-700">{c.inUse}</b> <span className="text-slate-500">in use</span>{c.issues > 0 && <> <span className="text-slate-300">·</span> <b className="font-semibold text-amber-600">{c.issues}</b> <span className="text-slate-500">repair / defective</span></>}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </SectionCard>
      ) : (
      <SectionCard flush className="mt-5 min-w-0" title={filters.category || "Units"} description={`${shown.length} unit record${shown.length === 1 ? "" : "s"}`}
        action={<div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={backToCategories} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><ArrowLeft size={13} /> All categories</button>
          {canEdit && filters.department && <button type="button" onClick={() => setDialog({ type: "deleteDept", name: filters.department })} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"><Trash2 size={13} /> Delete department</button>}
        </div>}>
        {shown.length === 0 ? <EmptyState icon={Boxes} title={loading ? "Loading…" : filtering ? "No units match your filters" : "No units yet"} description={loading ? undefined : filtering ? "Try a different search or clear the filters." : "Add the computers and equipment the IT Department holds to start the inventory."} className="py-16" /> : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">{columns.map((h) => <th key={h} className="whitespace-nowrap border-b border-neutral-200 bg-slate-50/80 px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
              <tbody>
                  {pageItems.map((a) => (
                    <tr key={a.id} onClick={() => setDialog({ type: "view", asset: a })} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) setDialog({ type: "view", asset: a }); }} className="cursor-pointer border-b border-neutral-100 hover:bg-sky-50/40">
                      <td className="px-4 py-3"><div className="font-semibold">{a.brand || a.name}</div>{a.brand_model && <div className="text-xs text-neutral-500">{a.brand_model}</div>}</td>
                      {visible["Property no."] && <td className="whitespace-nowrap px-4 py-3">{a.asset_tag ? <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs text-slate-600">{a.asset_tag}</span> : dash}</td>}
                      {visible["Serial no."] && <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{a.serial_no || dash}</td>}
                      {visible["OS"] && <td className="px-4 py-3">{a.os || dash}</td>}
                      {visible["Processor"] && <td className="min-w-[200px] px-4 py-3">{a.processor || dash}</td>}
                      {visible["Memory"] && <td className="whitespace-nowrap px-4 py-3">{a.memory || dash}</td>}
                      {visible["Storage"] && <td className="whitespace-nowrap px-4 py-3">{a.storage || dash}</td>}
                      {visible["Year"] && <td className="px-4 py-3 tabular-nums">{a.year || dash}</td>}
                      {visible["Type"] && <td className="whitespace-nowrap px-4 py-3">{a.category}</td>}
                      {visible["User"] && <td className="min-w-[140px] px-4 py-3">{a.assigned_to || dash}</td>}
                      {(() => { const pm = pmInfo(a); return <td className="whitespace-nowrap px-4 py-3"><Badge className={PM_STYLE[pm.state]}>{pmText(pm)}</Badge></td>; })()}
                      <td className="px-4 py-3"><Badge className={statusClass(a.status)}>{a.status}</Badge></td>
                      {canEdit && <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}><div className="flex items-center gap-1.5">
                        <button onClick={() => setDialog({ type: "edit", asset: a })} aria-label={`Edit ${a.name}`} title="Edit unit" className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-sky-200 hover:bg-sky-50 hover:text-sky-700"><Pencil size={14} /></button>
                        <button onClick={() => setDialog({ type: "delete", asset: a })} aria-label={`Delete ${a.name}`} title="Delete unit" className="grid h-8 w-8 place-items-center rounded-lg border border-rose-200 bg-white text-rose-600 transition hover:bg-rose-50"><Trash2 size={14} /></button>
                      </div></td>}
                    </tr>
                  ))}
              </tbody>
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
      )}

      {dialog?.type === "category" && <InventoryCategoryDialog onClose={() => setDialog(null)} onSave={addCategory} />}
      {dialog?.type === "view" && <InventoryDetailsDialog asset={assets.find((x) => x.id === dialog.asset.id) || dialog.asset} onLogPm={canLogPm ? () => setDialog({ type: "pmreport", asset: assets.find((x) => x.id === dialog.asset.id) || dialog.asset }) : null} readOnlyPm={!canLogPm} onViewReport={(id) => setDialog({ type: "pmview", id })} onPmChanged={() => reload(true)} onClose={() => setDialog(null)} onEdit={canEdit ? () => setDialog({ type: "edit", asset: dialog.asset }) : null} onDelete={canEdit ? () => setDialog({ type: "delete", asset: dialog.asset }) : null} />}
      {dialog?.type === "pmreport" && <InventoryPmReportDialog asset={dialog.asset} onClose={() => setDialog(null)} onSaved={async (id) => { await reload(true); notify("PM report saved."); setDialog({ type: "pmview", id }); }} />}
      {dialog?.type === "pmview" && <InventoryPmReportViewer id={dialog.id} onClose={() => setDialog(null)} />}
      {dialog?.type === "deleteDept" && <InventoryDeleteDepartmentDialog department={dialog.name} items={deptItems(dialog.name)} onClose={() => setDialog(null)} onConfirm={() => removeDepartment(dialog.name)} />}
      {dialog?.type === "import" && <InventoryImportDialog onClose={() => setDialog(null)} onDone={imported} />}
      {dialog?.type === "edit" && <InventoryAssetDialog asset={dialog.asset} assets={assets} categories={types} defaultCategory={filters.category} onClose={() => setDialog(null)} onSave={save} />}
      {dialog?.type === "delete" && <ConfirmDialog destructive title="Delete unit" confirmLabel="Delete unit" busyLabel="Deleting…" description={<>Permanently delete <b className="font-semibold text-slate-700">{dialog.asset.name}</b>{dialog.asset.assigned_to ? <> (used by {dialog.asset.assigned_to})</> : null} from the inventory? If it is just retired, set its status to Disposed instead.</>} onConfirm={() => remove(dialog.asset)} onClose={() => setDialog(null)} />}
    </div>
  );
}