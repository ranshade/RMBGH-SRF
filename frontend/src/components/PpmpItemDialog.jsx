import React, { useMemo, useState } from "react";
import { ReceiptText } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FilterSelect } from "@/components/FilterSelect";
import { DialogBody, DialogSection, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { EXPENSE_CLASSES, MONTHS, PPMP_MODES, PROCUREMENT_STATUSES, UNITS, emptyMonths, peso, totalQty } from "@/lib/ppmp";
import { cn } from "@/lib/utils";

const label = "block space-y-1.5 text-sm font-medium text-slate-700";
const CATEGORIES = ["Computers and peripherals", "Network equipment", "Software and licenses", "Supplies and materials", "Repairs and parts", "Furniture and fixtures", "Other equipment"];

/** Add or edit one PPMP line. `item` may be a draft prefilled from the inventory or a service request. When the plan is approved only the progress and remarks can change. */
export function PpmpItemDialog({ plan, item, locked, readOnly = false, onClose, onSave }) {
  const editing = !!item?.id;
  const [v, setV] = useState(() => ({
    expense_class: item?.expense_class || "MOOE", category: item?.category || "", item_name: item?.item_name || "", specification: item?.specification || "", unit: item?.unit || "piece",
    unit_cost: item?.unit_cost ? String(item.unit_cost) : "", mode: item?.mode || "Small Value Procurement", justification: item?.justification || "",
    procurement_status: item?.procurement_status || "Planned", remarks: item?.remarks || "",
  }));
  const [months, setMonths] = useState(() => (item?.monthly_qty?.length === 12 ? item.monthly_qty.map(String) : emptyMonths().map(String)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setV((c) => ({ ...c, [k]: e.target.value }));
  const qty = useMemo(() => months.map((m) => Math.max(0, Math.floor(Number(m) || 0))), [months]);
  const total = totalQty(qty);
  const cost = Number(v.unit_cost) || 0;
  const lock = (locked && editing) || readOnly;

  async function submit(e) {
    e.preventDefault();
    if (readOnly) return;
    if (lock) {
      setBusy(true); setError("");
      try { await onSave({ procurement_status: v.procurement_status, remarks: v.remarks.trim() || null }); onClose(); } catch (err) { setError(err.message); setBusy(false); }
      return;
    }
    if (v.item_name.trim().length < 2) { setError("Enter the item name."); return; }
    if (!(Number(v.unit_cost) >= 0) || v.unit_cost === "") { setError("Enter the estimated unit cost (0 if not yet known)."); return; }
    if (total < 1) { setError("Enter a quantity for at least one month."); return; }
    setBusy(true); setError("");
    try {
      await onSave({
        expense_class: v.expense_class, category: v.category.trim() || null, item_name: v.item_name.trim(), specification: v.specification.trim() || null, unit: v.unit.trim() || "piece",
        unit_cost: Number(v.unit_cost), monthly_qty: qty, mode: v.mode, justification: v.justification.trim() || null, source: item?.source || "manual",
        inventory_asset_ids: item?.inventory_asset_ids || [], ticket_numbers: item?.ticket_numbers || [], item_request_ids: item?.item_request_ids || [], procurement_status: v.procurement_status, remarks: v.remarks.trim() || null,
      });
      onClose();
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="pi-desc" className={cn(SCROLL_DIALOG, "max-w-3xl")}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3"><TitleTile icon={ReceiptText} />
            <div className="min-w-0"><DialogTitle className="leading-tight">{readOnly ? "PPMP item" : editing ? "Edit PPMP item" : "Add PPMP item"}</DialogTitle>
              <DialogDescription id="pi-desc" className="mt-1">FY {plan.fiscal_year} · {plan.office}{readOnly ? " · View only" : lock ? " · Approved: only progress and remarks can change" : ""}</DialogDescription></div></div>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody>
            {item?.source && item.source !== "manual" && (
              <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-900">
                {item.source === "inventory" ? <>Linked to <b>{(item.inventory_asset_ids || []).length}</b> inventory unit{(item.inventory_asset_ids || []).length === 1 ? "" : "s"} that this purchase replaces.</> : item.source === "item_request" ? <>Covers <b>{(item.item_request_ids || []).length}</b> approved item request{(item.item_request_ids || []).length === 1 ? "" : "s"} from departments.</> : <>Linked to service request <b>{(item.ticket_numbers || []).join(", ")}</b>.</>}
                {" "}Fill in the cost and the months you plan to buy it.
              </div>
            )}
            <DialogSection title="Item">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={cn(label, "sm:col-span-2")}>Item / description<Input value={v.item_name} onChange={set("item_name")} maxLength={160} disabled={lock} placeholder="e.g. Desktop computer, Core i5, 8 GB RAM" /></label>
                <label className={cn(label, "sm:col-span-2")}>Specification <span className="font-normal text-slate-400">(optional)</span><Textarea value={v.specification} onChange={set("specification")} rows={2} maxLength={2000} disabled={lock} className="resize-none" /></label>
                <div className={label}>Expense class<FilterSelect value={v.expense_class} onValueChange={(x) => setV((c) => ({ ...c, expense_class: x }))} aria-label="Expense class" className={cn("h-10", lock && "pointer-events-none opacity-60")} options={EXPENSE_CLASSES.map((c) => ({ value: c, label: c === "MOOE" ? "MOOE (supplies, repairs, services)" : "Capital Outlay (equipment)" }))} /></div>
                <label className={label}>Category <span className="font-normal text-slate-400">(optional)</span><Input list="ppmp-cats" value={v.category} onChange={set("category")} maxLength={60} disabled={lock} /><datalist id="ppmp-cats">{CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist></label>
                <label className={label}>Unit of measure<Input list="ppmp-units" value={v.unit} onChange={set("unit")} maxLength={30} disabled={lock} /><datalist id="ppmp-units">{UNITS.map((u) => <option key={u} value={u} />)}</datalist></label>
                <label className={label}>Estimated unit cost (₱)<Input type="number" inputMode="decimal" min={0} step="0.01" value={v.unit_cost} onChange={set("unit_cost")} disabled={lock} placeholder="0.00" /></label>
              </div>
            </DialogSection>

            <DialogSection title="Quantity per month" description="How many you plan to buy in each month.">
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-12">
                {MONTHS.map((m, i) => (
                  <label key={m} className="space-y-1 text-center text-[11px] font-semibold uppercase tracking-wide text-slate-500">{m}
                    <Input type="number" inputMode="numeric" min={0} step={1} value={months[i] === "0" ? "" : months[i]} onChange={(e) => setMonths((c) => c.map((x, j) => (j === i ? e.target.value : x)))} disabled={lock} aria-label={`Quantity in ${m}`} className="h-9 px-1 text-center text-sm" />
                  </label>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm">
                <span>Total quantity: <b className="tabular-nums">{total}</b> {v.unit}{total === 1 ? "" : "s"}</span>
                <span>Estimated cost: <b className="tabular-nums text-sky-800">{peso(total * cost)}</b></span>
                {!lock && total > 0 && <button type="button" onClick={() => setMonths(emptyMonths().map(String))} className="text-xs font-semibold text-slate-500 hover:underline">Clear months</button>}
              </div>
            </DialogSection>

            <DialogSection title="Procurement">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className={label}>Mode of procurement<FilterSelect value={v.mode} onValueChange={(x) => setV((c) => ({ ...c, mode: x }))} aria-label="Mode of procurement" className={cn("h-10", lock && "pointer-events-none opacity-60")} options={PPMP_MODES.map((m) => ({ value: m, label: m }))} /></div>
                {editing && <div className={label}>Progress<FilterSelect value={v.procurement_status} onValueChange={(x) => setV((c) => ({ ...c, procurement_status: x }))} aria-label="Procurement progress" className={cn("h-10", readOnly && "pointer-events-none opacity-60")} options={PROCUREMENT_STATUSES.map((s) => ({ value: s, label: s }))} /></div>}
                <label className={cn(label, "sm:col-span-2")}>Justification <span className="font-normal text-slate-400">(optional)</span><Textarea value={v.justification} onChange={set("justification")} rows={2} maxLength={1000} disabled={lock} className="resize-none" placeholder="Why this is needed" /></label>
                <label className={cn(label, "sm:col-span-2")}>Remarks <span className="font-normal text-slate-400">(optional)</span><Input value={v.remarks} onChange={set("remarks")} maxLength={1000} disabled={readOnly} /></label>
              </div>
            </DialogSection>
            {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
          </DialogBody>
          <DialogFooter className={cn(FOOTER_BAR, "sm:justify-end")}>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>{readOnly ? "Close" : "Cancel"}</Button>
            {!readOnly && <Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add to PPMP"}</Button>}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
