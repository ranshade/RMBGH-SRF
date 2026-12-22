import React, { useMemo, useState } from "react";
import { CalendarCheck, Download, FileText, Plus, Printer, Search, X } from "lucide-react";
import { useLoad, fmtDay } from "@/lib/borrow";
import { PM_STYLE } from "@/lib/inventory";
import { api } from "@/lib/api";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { InventoryPmPanel } from "@/components/InventoryPmPanel";
import { InventoryPmDialog } from "@/components/InventoryPmDialog";
import { InventoryPmReportDialog } from "@/components/InventoryPmReportDialog";
import { InventoryPmReportViewer } from "@/components/InventoryPmReportViewer";
import { InventoryPmHistoryDialog } from "@/components/InventoryPmHistoryDialog";
import { InventoryPmExportDialog } from "@/components/InventoryPmExportDialog";
import { InventoryUnitPicker } from "@/components/InventoryUnitPicker";
import { InventoryDetailsDialog } from "@/components/InventoryDetailsDialog";
import { InventoryAssetDialog } from "@/components/InventoryAssetDialog";

const STEP = 25;

/** Super Admin: PM schedule (what is due) and the digital Preventive Maintenance Reports. */
/** canEdit = Preventive Maintenance "edit" access; canEditAssets = Asset Management "edit" access (changing a unit's own details). Without canEdit the page is view-only. */
export function AdminPreventiveMaintenance({ notify, canEdit = true, canEditAssets = true }) {
  const { data: assets, reload: reloadAssets } = useLoad("/admin/inventory", notify);
  const { data: reports, loading, reload: reloadReports } = useLoad("/admin/inventory/pm/reports", notify);
  const [tab, setTab] = useState("schedule");
  const [dialog, setDialog] = useState(null); // { type: 'pick' | 'report' | 'quick' | 'view' | 'unit', ... }
  const [search, setSearch] = useState("");
  const [limit, setLimit] = useState(STEP);
  const refresh = () => Promise.all([reloadAssets(true), reloadReports(true)]);

  const countsByUnit = useMemo(() => reports.reduce((m, r) => { if (r.asset) m[r.asset.id] = (m[r.asset.id] || 0) + 1; return m; }, {}), [reports]);
  const q = search.trim().toLowerCase();
  const shown = useMemo(() => reports.filter((r) => !q || [r.reference_no, r.performed_by, r.noted_by, r.asset?.department, r.asset?.brand, r.asset?.brand_model, r.asset?.asset_tag, r.snapshot?.equipment, r.snapshot?.serial_number].some((v) => (v || "").toLowerCase().includes(q))), [reports, q]);
  const rows = shown.slice(0, limit);

  async function quickSave(payload, list) {
    if (list.length === 1) await api(`/admin/inventory/${list[0].id}/pm`, { method: "POST", body: JSON.stringify(payload) });
    else await api("/admin/inventory/pm/bulk", { method: "POST", body: JSON.stringify({ ...payload, ids: list.map((a) => a.id) }) });
    notify(list.length === 1 ? "Preventive maintenance logged." : `Preventive maintenance logged for ${list.length} units.`);
    await refresh();
  }
  const liveAsset = (a) => assets.find((x) => x.id === a.id) || a;
  const tabBtn = (id, text) => <button type="button" onClick={() => setTab(id)} aria-pressed={tab === id} className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === id ? "bg-sky-50 text-sky-800 ring-1 ring-sky-200" : "text-slate-600 hover:bg-slate-100"}`}>{text}</button>;

  return (
    <div className="page-shell">
      <PageHeader icon={CalendarCheck} title="Preventive Maintenance" description="PM schedule of the IT Department's units and the digital Preventive Maintenance Report. Visible to Super Admin only."
        action={<div className="flex flex-wrap items-center gap-2"><Button variant="outline" onClick={() => setDialog({ type: "export" })} className="h-11 gap-2 rounded-xl px-4 font-semibold"><Download size={15} /> Generate report</Button>{canEdit && <Button variant="primary" onClick={() => setDialog({ type: "pick" })} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-brand/15"><Plus size={16} /> New PM report</Button>}</div>} />

      <div className="mt-5 flex flex-wrap gap-2">{tabBtn("schedule", "Schedule")}{tabBtn("reports", `Reports${reports.length ? ` (${reports.length})` : ""}`)}</div>

      {tab === "schedule" ? (
        <InventoryPmPanel assets={assets} counts={countsByUnit} onHistory={(a) => setDialog({ type: "history", asset: a })} onOpen={(a) => setDialog({ type: "unit", asset: a })}
          onLog={canEdit ? (list, onDone) => (list.length === 1 ? setDialog({ type: "report", asset: list[0] }) : setDialog({ type: "quick", assets: list, onDone })) : undefined} />
      ) : (
        <SectionCard flush className="mt-5" title="PM reports" description="Newest first. Open one to view or print it like the paper form.">
          <div className="border-b border-slate-100 p-4">
            <label className="relative block max-w-xl"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => { setSearch(e.target.value); setLimit(STEP); }} placeholder="Search reference no., department, unit, serviced by…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}</label>
          </div>
          {shown.length === 0 ? <EmptyState icon={FileText} title={loading ? "Loading…" : reports.length ? "No reports match" : "No PM reports yet"} description={loading ? undefined : reports.length ? "Try a different search." : "Click New PM report to fill in the form for a unit."} className="py-14" /> : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">{["Reference", "PMS date", "Unit", "Department", "Result", "Checks", "Serviced by", ""].map((h, i) => <th key={i} className="whitespace-nowrap border-b border-neutral-200 bg-slate-50/80 px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id} onClick={() => setDialog({ type: "view", id: r.id })} className="cursor-pointer border-b border-neutral-100 hover:bg-sky-50/40">
                        <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">{r.reference_no}</td>
                        <td className="whitespace-nowrap px-4 py-3">{fmtDay(r.performed_on)}</td>
                        <td className="px-4 py-3"><div className="font-semibold">{r.snapshot?.equipment || r.asset?.brand || r.asset?.name || "Deleted unit"}</div><div className="text-xs text-neutral-500">{[r.snapshot?.brand_model || r.asset?.brand_model, r.snapshot?.asset_number || r.asset?.asset_tag].filter(Boolean).join(" · ")}</div></td>
                        <td className="px-4 py-3">{r.snapshot?.department || r.asset?.department || <span className="text-slate-400">—</span>}</td>
                        <td className="px-4 py-3"><Badge className={r.result === "Good" ? PM_STYLE.ok : PM_STYLE.soon}>{r.result === "Good" ? "Good" : "Needs repair"}</Badge></td>
                        <td className="whitespace-nowrap px-4 py-3 text-slate-600">{r.has_report ? <><b className="font-semibold text-emerald-700">{r.pass}</b> pass{r.fail > 0 && <> · <b className="font-semibold text-rose-600">{r.fail}</b> fail</>}</> : <span className="text-slate-400">Quick log</span>}</td>
                        <td className="px-4 py-3">{r.performed_by}</td>
                        <td className="px-4 py-3 text-right"><span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"><Printer size={13} /> View / Print</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm text-slate-500">
                <span>Showing <b className="font-semibold text-slate-700">{rows.length}</b> of <b className="font-semibold text-slate-700">{shown.length}</b> report{shown.length === 1 ? "" : "s"}</span>
                {rows.length < shown.length && <Button size="sm" variant="outline" onClick={() => setLimit((n) => n + STEP)} className="rounded-lg">Show {Math.min(STEP, shown.length - rows.length)} more</Button>}
              </div>
            </>
          )}
        </SectionCard>
      )}

      {dialog?.type === "export" && <InventoryPmExportDialog assets={assets} reports={reports} onClose={() => setDialog(null)} onError={(m) => notify(m, "error")} />}
      {dialog?.type === "pick" && <InventoryUnitPicker assets={assets} onClose={() => setDialog(null)} onPick={(a) => setDialog({ type: "report", asset: a })} />}
      {dialog?.type === "report" && <InventoryPmReportDialog asset={liveAsset(dialog.asset)} onClose={() => setDialog(null)} onSaved={async (id) => { await refresh(); notify("PM report saved."); setDialog({ type: "view", id, back: dialog.asset }); }} />}
      {dialog?.type === "quick" && <InventoryPmDialog assets={dialog.assets} onClose={() => setDialog(null)} onSave={async (payload) => { await quickSave(payload, dialog.assets); dialog.onDone?.(); }} />}
      {dialog?.type === "history" && <InventoryPmHistoryDialog asset={liveAsset(dialog.asset)} reports={reports.filter((r) => r.asset?.id === dialog.asset.id)} onClose={() => setDialog(null)} onView={(id) => setDialog({ type: "view", id, back: dialog.asset })} onNew={canEdit ? () => setDialog({ type: "report", asset: dialog.asset }) : undefined} />}
      {dialog?.type === "view" && <InventoryPmReportViewer id={dialog.id} onClose={() => setDialog(dialog.back ? { type: "history", asset: dialog.back } : null)} />}
      {dialog?.type === "unit" && <InventoryDetailsDialog asset={liveAsset(dialog.asset)} onClose={() => setDialog(null)} onEdit={canEditAssets ? () => setDialog({ type: "edit", asset: dialog.asset }) : null} onDelete={null}
        onLogPm={canEdit ? () => setDialog({ type: "report", asset: dialog.asset }) : null} readOnlyPm={!canEdit} onViewReport={(id) => setDialog({ type: "view", id })} onPmChanged={refresh} />}
      {dialog?.type === "edit" && <InventoryAssetDialog asset={liveAsset(dialog.asset)} assets={assets} onClose={() => setDialog(null)} onSave={async (payload, asset) => { await api(`/admin/inventory/${asset.id}`, { method: "PATCH", body: JSON.stringify(payload) }); notify("Unit updated."); await refresh(); }} />}
    </div>
  );
}
