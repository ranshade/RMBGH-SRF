import React, { useCallback, useEffect, useMemo, useState } from "react";
import { BadgeCheck, CalendarRange, CircleDollarSign, Download, FileText, Lightbulb, Package, Pencil, Plus, ReceiptText, RotateCcw, Search, Send, Trash2, Undo2, Wrench, X } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/borrow";
import { EXPENSE_CLASSES, ITEM_STYLE, MONTHS, PLAN_STYLE, PROCUREMENT_STATUSES, SOURCE_LABEL, budget, budgetByClass, budgetByQuarter, downloadPpmp, inventorySuggestions, itemRequestSuggestions, lineTotal, peso, requestSuggestions, totalQty } from "@/lib/ppmp";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { FilterSelect } from "@/components/FilterSelect";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PpmpApproveDialog, PpmpPlanDialog } from "@/components/PpmpPlanDialog";
import { PpmpItemDialog } from "@/components/PpmpItemDialog";
import { PpmpSuggestions } from "@/components/PpmpSuggestions";

const Pill = ({ className, children }) => <span className={`inline-flex whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
const json = (o) => JSON.stringify(o);

/** Super Admin: the IT Department's PPMP, one plan per fiscal year. Pick the year; the workspace below is keyed by the plan so each year loads fresh. */
/** canEdit = PPMP "edit" access. Without it the plan can be read and exported, nothing more. */
export function AdminPpmp({ notify, canEdit = true }) {
  const { data: plans, reload: reloadPlans, loading } = useLoad("/admin/ppmp/plans", notify);
  const [planId, setPlanId] = useState(null);
  const [creating, setCreating] = useState(false);
  const thisYear = new Date().getFullYear();
  const plan = plans.find((p) => p.id === planId) || plans.find((p) => p.fiscal_year === thisYear) || plans[0] || null;

  async function createPlan(payload) {
    const res = await api("/admin/ppmp/plans", { method: "POST", body: json(payload) });
    notify(`PPMP for FY ${res.data.fiscal_year} created.`);
    await reloadPlans(true);
    setPlanId(res.data.id);
  }

  if (!plan) {
    return (
      <div className="page-shell">
        <PageHeader icon={ReceiptText} title="PPMP" description="Project Procurement Management Plan of the IT Department. Visible to Super Admin only."
          action={canEdit ? <Button variant="primary" onClick={() => setCreating(true)} className="h-11 gap-2 rounded-xl px-5 font-semibold"><Plus size={16} /> New PPMP</Button> : null} />
        <SectionCard flush className="mt-5"><EmptyState icon={ReceiptText} title={loading ? "Loading…" : "No PPMP yet"} description={loading ? undefined : canEdit ? "Create the plan for a fiscal year, then add the items you will buy. The inventory and service requests suggest what to include." : "No PPMP has been created yet."} className="py-16" /></SectionCard>
        {creating && <PpmpPlanDialog plans={plans} onClose={() => setCreating(false)} onSave={createPlan} />}
      </div>
    );
  }
  return <PpmpWorkspace key={plan.id} canEdit={canEdit} plan={plan} plans={plans} notify={notify} reloadPlans={reloadPlans} onSelectPlan={setPlanId} onCreatePlan={createPlan} />;
}

function PpmpWorkspace({ canEdit, plan, plans, notify, reloadPlans, onSelectPlan, onCreatePlan }) {
  const { data: items, reload: reloadItems, loading } = useLoad(`/admin/ppmp/plans/${plan.id}/items`, notify);
  const [tab, setTab] = useState("items");
  const [dialog, setDialog] = useState(null); // { type: item | newPlan | editPlan | approve | delItem | delPlan, ... }
  const [search, setSearch] = useState("");
  const [cls, setCls] = useState("");
  const [status, setStatus] = useState("");
  const [src, setSrc] = useState({ assets: [], reports: [], itemRequests: [], loading: true });
  const locked = plan.status === "Approved";
  const readOnly = !canEdit;

  const loadSources = useCallback(async () => {
    try { const [a, r, ir] = await Promise.all([api("/admin/inventory"), api("/admin/reports"), api("/admin/item-requests").catch(() => ({ data: [] }))]); setSrc({ assets: a.data || [], reports: r.data || [], itemRequests: ir.data || [], loading: false }); }
    catch { setSrc((s) => ({ ...s, loading: false })); }
  }, []);
  useEffect(() => { loadSources(); }, [loadSources]);

  const inventory = useMemo(() => inventorySuggestions(src.assets, items), [src.assets, items]);
  const requests = useMemo(() => requestSuggestions(src.reports, items), [src.reports, items]);
  const itemGroups = useMemo(() => itemRequestSuggestions(src.itemRequests, items), [src.itemRequests, items]);
  const suggestionCount = inventory.length + requests.length + itemGroups.length;
  const byClass = useMemo(() => budgetByClass(items), [items]);
  const quarters = useMemo(() => budgetByQuarter(items), [items]);
  const refresh = async () => { await Promise.all([reloadPlans(true), reloadItems(true), loadSources()]); };

  const q = search.trim().toLowerCase();
  const shown = items.filter((i) => (!cls || i.expense_class === cls) && (!status || i.procurement_status === status) && (!q || [i.item_name, i.specification, i.category, i.justification, ...(i.ticket_numbers || [])].some((v) => (v || "").toLowerCase().includes(q))));

  async function saveItem(payload, existing) {
    if (existing?.id) await api(`/admin/ppmp/items/${existing.id}`, { method: "PATCH", body: json(payload) });
    else await api(`/admin/ppmp/plans/${plan.id}/items`, { method: "POST", body: json(payload) });
    notify(existing?.id ? "Item updated." : "Item added to the PPMP.");
    await refresh();
  }
  async function setProgress(item, value) {
    try { await api(`/admin/ppmp/items/${item.id}`, { method: "PATCH", body: json({ procurement_status: value }) }); await refresh(); }
    catch (e) { notify(e.message, "error"); }
  }
  async function patchPlan(patch, message) { await api(`/admin/ppmp/plans/${plan.id}`, { method: "PATCH", body: json(patch) }); notify(message); await reloadPlans(true); }
  async function exportExcel() { try { await downloadPpmp(plan, items); } catch (e) { notify(e.message || "Could not generate the file.", "error"); } }
  const flow = async (patch, message) => { try { await patchPlan(patch, message); } catch (e) { notify(e.message, "error"); } };

  const tabBtn = (id, text, badge) => <button type="button" onClick={() => setTab(id)} aria-pressed={tab === id} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${tab === id ? "bg-sky-50 text-sky-800 ring-1 ring-sky-200" : "text-slate-600 hover:bg-slate-100"}`}>{text}{badge > 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-700">{badge}</span>}</button>;

  return (
    <div className="page-shell">
      <PageHeader icon={ReceiptText} title="PPMP" description="Project Procurement Management Plan of the IT Department. Connected to the inventory and to service requests. Visible to Super Admin only."
        action={<div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={exportExcel} disabled={!items.length} className="h-11 gap-2 rounded-xl px-4 font-semibold"><Download size={15} /> Export Excel</Button>
          {canEdit && <Button variant="primary" onClick={() => setDialog({ type: "item", item: null })} disabled={locked} title={locked ? "Approved: reopen the PPMP to add items" : undefined} className="h-11 gap-2 rounded-xl px-5 font-semibold shadow-sm shadow-brand/15"><Plus size={16} /> Add item</Button>}
        </div>} />

      <SectionCard className="mt-5" contentClassName="flex flex-wrap items-center gap-3">
        <div className="w-52"><FilterSelect value={String(plan.id)} onValueChange={(v) => onSelectPlan(Number(v))} aria-label="Fiscal year" className="h-10 font-semibold" options={plans.map((p) => ({ value: String(p.id), label: `FY ${p.fiscal_year}` }))} /></div>
        <Pill className={PLAN_STYLE[plan.status]}>{plan.status}</Pill>
        <div className="min-w-0 flex-1 text-sm text-slate-500">{plan.office}{plan.prepared_by ? ` · prepared by ${plan.prepared_by}` : ""}{plan.approved_by ? ` · approved by ${plan.approved_by}` : ""}</div>
        {canEdit && <div className="flex flex-wrap items-center gap-2">
          {plan.status === "Draft" && <Button size="sm" onClick={() => flow({ status: "Submitted" }, "PPMP submitted for approval.")} disabled={!items.length} className="gap-1.5 rounded-lg"><Send size={13} /> Submit</Button>}
          {plan.status === "Submitted" && <><Button size="sm" onClick={() => setDialog({ type: "approve" })} className="gap-1.5 rounded-lg"><BadgeCheck size={13} /> Approve</Button><Button size="sm" variant="outline" onClick={() => flow({ status: "Draft" }, "PPMP returned to draft.")} className="gap-1.5 rounded-lg"><Undo2 size={13} /> Back to draft</Button></>}
          {plan.status === "Approved" && <Button size="sm" variant="outline" onClick={() => flow({ status: "Draft" }, "PPMP reopened as a draft.")} className="gap-1.5 rounded-lg"><RotateCcw size={13} /> Reopen</Button>}
          <Button size="sm" variant="outline" onClick={() => setDialog({ type: "editPlan" })} disabled={locked} className="gap-1.5 rounded-lg"><Pencil size={13} /> Details</Button>
          <Button size="sm" variant="outline" onClick={() => setDialog({ type: "newPlan" })} className="gap-1.5 rounded-lg"><Plus size={13} /> New year</Button>
          {plan.status === "Draft" && <Button size="sm" variant="outline" onClick={() => setDialog({ type: "delPlan" })} className="gap-1.5 rounded-lg border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700"><Trash2 size={13} /> Delete</Button>}
        </div>}
      </SectionCard>

      <StatGrid className="mt-5">
        <StatCard label="Items" value={items.filter((i) => i.procurement_status !== "Cancelled").length} icon={Package} tone="sky" hint={`${items.filter((i) => i.procurement_status === "Delivered").length} delivered`} />
        <StatCard label="Estimated budget" value={peso(budget(items))} icon={CircleDollarSign} tone="emerald" />
        <StatCard label="Capital Outlay" value={peso(byClass["Capital Outlay"])} icon={Package} tone="slate" hint="Equipment" />
        <StatCard label="MOOE" value={peso(byClass.MOOE)} icon={Wrench} tone="amber" hint="Supplies, repairs, services" />
      </StatGrid>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <CalendarRange size={15} className="text-slate-400" /><span className="text-xs font-semibold uppercase tracking-wider text-slate-500">By quarter</span>
        {quarters.map((v, i) => <span key={i} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs"><b className="font-semibold">Q{i + 1}</b> <span className="tabular-nums">{peso(v)}</span></span>)}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">{tabBtn("items", `Items (${items.length})`)}{tabBtn("suggestions", "Suggestions", suggestionCount)}</div>

      {tab === "suggestions" ? <PpmpSuggestions inventory={inventory} requests={requests} itemRequests={itemGroups} locked={locked || readOnly} readOnly={readOnly} loading={src.loading} onAdd={(draft) => setDialog({ type: "item", item: draft })} /> : (
        <SectionCard flush className="mt-5" title="PPMP items" description="Click an item to edit it. Change the progress right in the table as the purchase moves along.">
          <div className="grid gap-2.5 border-b border-slate-100 p-4 lg:grid-cols-[minmax(240px,1.6fr)_repeat(2,minmax(160px,.7fr))]">
            <label className="relative min-w-0"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search PPMP items" placeholder="Search items, justification, ticket…" className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-10 pr-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:ring-4 focus:ring-sky-50" />{search && <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100"><X size={14} /></button>}</label>
            <FilterSelect value={cls || "all"} onValueChange={(v) => setCls(v === "all" ? "" : v)} aria-label="Filter by expense class" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700" options={[{ value: "all", label: "All classes" }, ...EXPENSE_CLASSES.map((c) => ({ value: c, label: c }))]} />
            <FilterSelect value={status || "all"} onValueChange={(v) => setStatus(v === "all" ? "" : v)} aria-label="Filter by progress" className="h-11 rounded-xl border-slate-200 bg-white text-slate-700" options={[{ value: "all", label: "All progress" }, ...PROCUREMENT_STATUSES.map((s) => ({ value: s, label: s }))]} />
          </div>
          {shown.length === 0 ? (
            <EmptyState icon={items.length ? FileText : Lightbulb} className="py-14" title={loading ? "Loading…" : items.length ? "No items match" : "No items yet"}
              description={loading ? undefined : items.length ? "Try a different search or filter." : suggestionCount ? `There are ${suggestionCount} suggestions from the inventory and service requests. Open the Suggestions tab, or add an item yourself.` : "Click Add item to start the plan."} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left text-sm">
                <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">{["Item", "Class", "Unit cost", "Qty", "Total cost", "Schedule", "Mode", "Progress", ""].map((h, i) => <th key={i} className={`whitespace-nowrap border-b border-neutral-200 bg-slate-50/80 px-4 py-3 font-semibold ${i >= 2 && i <= 4 ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
                <tbody>
                  {shown.map((i) => { const months = i.monthly_qty.map((n, m) => [MONTHS[m], n]).filter(([, n]) => n > 0); return (
                    <tr key={i.id} onClick={() => setDialog({ type: "item", item: i })} className={`cursor-pointer border-b border-neutral-100 hover:bg-sky-50/40 ${i.procurement_status === "Cancelled" ? "opacity-60" : ""}`}>
                      <td className="max-w-[22rem] px-4 py-3"><div className="font-semibold text-slate-900">{i.item_name}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">{i.source !== "manual" && <span className="rounded bg-sky-50 px-1.5 py-0.5 font-medium text-sky-700">{SOURCE_LABEL[i.source]}{i.source === "service_request" && i.ticket_numbers?.[0] ? ` · ${i.ticket_numbers[0]}` : ""}{i.source === "inventory" ? ` · ${i.inventory_asset_ids.length} unit${i.inventory_asset_ids.length === 1 ? "" : "s"}` : ""}{i.source === "item_request" ? ` · ${(i.item_request_ids || []).length} request${(i.item_request_ids || []).length === 1 ? "" : "s"}` : ""}</span>}{i.unit_cost === 0 && <span className="rounded bg-amber-50 px-1.5 py-0.5 font-medium text-amber-700">No cost yet</span>}{i.category && <span className="truncate">{i.category}</span>}</div></td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">{i.expense_class}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{peso(i.unit_cost)}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{totalQty(i.monthly_qty)} <span className="text-xs text-slate-400">{i.unit}</span></td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums">{peso(lineTotal(i))}</td>
                      <td className="max-w-[14rem] px-4 py-3"><div className="flex flex-wrap gap-1">{months.slice(0, 4).map(([m, n]) => <span key={m} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">{m} {n}</span>)}{months.length > 4 && <span className="px-1 text-[11px] text-slate-400">+{months.length - 4}</span>}</div></td>
                      <td className="px-4 py-3 text-xs text-slate-600">{i.mode}</td>
                      <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                        <select value={i.procurement_status} disabled={readOnly} onChange={(e) => setProgress(i, e.target.value)} aria-label={`Progress of ${i.item_name}`} className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-sky-300 ${ITEM_STYLE[i.procurement_status]}`}>{PROCUREMENT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
                      </td>
                      <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}><button type="button" disabled={locked || readOnly} hidden={readOnly} onClick={() => setDialog({ type: "delItem", item: i })} aria-label={`Remove ${i.item_name}`} title={locked ? "Approved: reopen to remove" : "Remove"} className="grid h-8 w-8 place-items-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-400"><Trash2 size={14} /></button></td>
                    </tr>); })}
                </tbody>
                <tfoot><tr className="bg-slate-50/80 text-sm font-semibold"><td colSpan={4} className="px-4 py-3 text-right text-slate-500">Total of the {shown.filter((i) => i.procurement_status !== "Cancelled").length} items shown</td><td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-sky-800">{peso(budget(shown))}</td><td colSpan={4} /></tr></tfoot>
              </table>
            </div>
          )}
        </SectionCard>
      )}

      {dialog?.type === "item" && <PpmpItemDialog plan={plan} item={dialog.item} locked={locked} readOnly={readOnly} onClose={() => setDialog(null)} onSave={(payload) => saveItem(payload, dialog.item)} />}
      {dialog?.type === "newPlan" && <PpmpPlanDialog plans={plans} onClose={() => setDialog(null)} onSave={onCreatePlan} />}
      {dialog?.type === "editPlan" && <PpmpPlanDialog plan={plan} plans={plans} onClose={() => setDialog(null)} onSave={(payload) => patchPlan(payload, "PPMP details saved.")} />}
      {dialog?.type === "approve" && <PpmpApproveDialog plan={plan} onClose={() => setDialog(null)} onApprove={(name) => patchPlan({ status: "Approved", approved_by: name }, "PPMP approved and locked.")} />}
      {dialog?.type === "delItem" && <ConfirmDialog destructive title="Remove item" confirmLabel="Remove item" busyLabel="Removing…" onClose={() => setDialog(null)} description={<>Remove <b className="font-semibold text-slate-700">{dialog.item.item_name}</b> from the FY {plan.fiscal_year} PPMP? It will show up in the suggestions again if it came from the inventory or a service request.</>} onConfirm={async () => { await api(`/admin/ppmp/items/${dialog.item.id}`, { method: "DELETE" }); notify("Item removed."); await refresh(); }} />}
      {dialog?.type === "delPlan" && <ConfirmDialog destructive title={`Delete FY ${plan.fiscal_year} PPMP`} confirmLabel="Delete PPMP" busyLabel="Deleting…" onClose={() => setDialog(null)} description={<>Permanently delete the FY {plan.fiscal_year} PPMP and its {items.length} item{items.length === 1 ? "" : "s"}? This cannot be undone.</>} onConfirm={async () => { await api(`/admin/ppmp/plans/${plan.id}`, { method: "DELETE" }); notify("PPMP deleted."); await reloadPlans(true); onSelectPlan(null); }} />}
    </div>
  );
}
