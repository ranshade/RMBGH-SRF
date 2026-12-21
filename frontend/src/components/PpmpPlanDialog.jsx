import React, { useState } from "react";
import { ReceiptText } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FilterSelect } from "@/components/FilterSelect";
import { DialogBody, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { cn } from "@/lib/utils";

const label = "block space-y-1.5 text-sm font-medium text-slate-700";

/** Create a PPMP for a fiscal year (optionally copying the items of another year) or edit its details. onSave(payload) must throw on failure. */
export function PpmpPlanDialog({ plan, plans, onClose, onSave }) {
  const editing = !!plan;
  const thisYear = new Date().getFullYear();
  const taken = new Set(plans.map((p) => p.fiscal_year));
  const firstFree = [thisYear + 1, thisYear, thisYear + 2, thisYear - 1].find((y) => !taken.has(y)) || thisYear + 3;
  const [v, setV] = useState({ fiscal_year: String(plan?.fiscal_year ?? firstFree), office: plan?.office || "Information Technology Department", prepared_by: plan?.prepared_by || "", remarks: plan?.remarks || "", copy_from: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setV((c) => ({ ...c, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    const year = Number(v.fiscal_year);
    if (!editing && (!Number.isInteger(year) || year < 2000 || year > 2100)) { setError("Enter a valid fiscal year."); return; }
    if (!editing && taken.has(year)) { setError(`There is already a PPMP for FY ${year}.`); return; }
    if (!v.office.trim()) { setError("Enter the office."); return; }
    setBusy(true); setError("");
    try {
      await onSave(editing ? { office: v.office.trim(), prepared_by: v.prepared_by.trim() || null, remarks: v.remarks.trim() || null }
        : { fiscal_year: year, office: v.office.trim(), prepared_by: v.prepared_by.trim() || null, remarks: v.remarks.trim() || null, copy_from: v.copy_from ? Number(v.copy_from) : null });
      onClose();
    } catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="plan-desc" className={cn(SCROLL_DIALOG, "max-w-lg")}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3"><TitleTile icon={ReceiptText} />
            <div className="min-w-0"><DialogTitle className="leading-tight">{editing ? `PPMP details · FY ${plan.fiscal_year}` : "New PPMP"}</DialogTitle>
              <DialogDescription id="plan-desc" className="mt-1">{editing ? "Who prepared it and the office it is for." : "One plan per fiscal year. You add the items afterwards."}</DialogDescription></div></div>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody>
            <div className="space-y-3">
              {!editing && <label className={label}>Fiscal year<Input type="number" inputMode="numeric" min={2000} max={2100} value={v.fiscal_year} onChange={set("fiscal_year")} /></label>}
              <label className={label}>Office<Input value={v.office} onChange={set("office")} maxLength={120} /></label>
              <label className={label}>Prepared by <span className="font-normal text-slate-400">(optional)</span><Input value={v.prepared_by} onChange={set("prepared_by")} maxLength={120} placeholder="Full name" /></label>
              <label className={label}>Remarks <span className="font-normal text-slate-400">(optional)</span><Textarea value={v.remarks} onChange={set("remarks")} rows={2} maxLength={1000} className="resize-none" /></label>
              {!editing && plans.length > 0 && (
                <div className={label}>Copy the items from <span className="font-normal text-slate-400">(optional)</span>
                  <FilterSelect value={v.copy_from || "none"} onValueChange={(x) => setV((c) => ({ ...c, copy_from: x === "none" ? "" : x }))} aria-label="Copy items from" className="h-10"
                    options={[{ value: "none", label: "Start empty" }, ...plans.map((p) => ({ value: String(p.id), label: `FY ${p.fiscal_year} (${p.items_count} items)` }))]} />
                  <p className="text-xs font-normal text-slate-500">Copied items start again as "Planned".</p>
                </div>
              )}
              {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
            </div>
          </DialogBody>
          <DialogFooter className={cn(FOOTER_BAR, "sm:justify-end")}>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save details" : "Create PPMP"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Approving needs the name of the approver. */
export function PpmpApproveDialog({ plan, onClose, onApprove }) {
  const [name, setName] = useState(plan.approved_by || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) { setError("Enter who approved this PPMP."); return; }
    setBusy(true); setError("");
    try { await onApprove(name.trim()); onClose(); } catch (err) { setError(err.message); setBusy(false); }
  }
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="appr-desc" className="max-w-md">
        <DialogHeader><DialogTitle>Approve FY {plan.fiscal_year} PPMP</DialogTitle><DialogDescription id="appr-desc">An approved PPMP is locked. Only the procurement progress of each item can change, unless you reopen it.</DialogDescription></DialogHeader>
        <form onSubmit={submit} noValidate className="mt-3 space-y-3">
          <label className={label}>Approved by<Input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={120} placeholder="Full name" /></label>
          {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button><Button type="submit" disabled={busy}>{busy ? "Approving…" : "Approve"}</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
