import React, { useMemo, useState } from "react";
import { CalendarCheck, Plus, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DialogBody, DialogSection, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { SignaturePad } from "@/components/SignaturePad";
import { api } from "@/lib/api";
import { addDaysISO, todayISO } from "@/lib/borrow";
import { useItEmployees, getActingEmployee } from "@/lib/itEmployees";
import { DEFAULT_CHECKLIST, CHECK_RESULTS } from "@/lib/pmReport";
import { cn } from "@/lib/utils";

const addMonthsISO = (iso, months) => { const [y, m, d] = iso.split("-").map(Number); const t = new Date(y, m - 1 + months, 1); const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); t.setDate(Math.min(d, last)); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; };
const RESULT_STYLE = { Pass: "bg-emerald-600 text-white", Fail: "bg-rose-600 text-white", "N/A": "bg-slate-500 text-white" };
const label = "block space-y-1.5 text-sm font-medium text-slate-700";

/** The paper Preventive Maintenance Report, filled in on screen for one unit. onSaved(reportId) runs after it is saved. */
export function InventoryPmReportDialog({ asset: a, onClose, onSaved }) {
  const [snapshot, setSnapshot] = useState({
    equipment: [a.brand, a.category].filter(Boolean).join(" ") || a.name, manufacturer: a.brand || "", brand_model: a.brand_model || a.brand || "",
    gsd_number: "", asset_number: a.asset_tag || "", department: a.department || "", serial_number: a.serial_no || "",
  });
  const [performedOn, setPerformedOn] = useState(todayISO());
  const [nextOn, setNextOn] = useState("");
  const [nextTouched, setNextTouched] = useState(false);
  const [reference, setReference] = useState("");
  const [checks, setChecks] = useState(() => DEFAULT_CHECKLIST.map((item) => ({ item, result: "Pass", remarks: "" })));
  const [notes, setNotes] = useState("");
  const [by, setBy] = useState(getActingEmployee());
  const itNames = useItEmployees();
  const [notedBy, setNotedBy] = useState("");
  const [bySig, setBySig] = useState(null);
  const [notedSig, setNotedSig] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // "Next PMS date" follows the schedule until the person types their own.
  const suggestedNext = useMemo(() => (a.pm_interval_months && performedOn ? addMonthsISO(performedOn, a.pm_interval_months) : ""), [a.pm_interval_months, performedOn]);
  const next = nextTouched ? nextOn : suggestedNext;
  const fails = checks.filter((c) => c.result === "Fail").length;

  const setSnap = (k) => (e) => setSnapshot((s) => ({ ...s, [k]: e.target.value }));
  const setCheck = (i, patch) => setChecks((list) => list.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  async function submit(e) {
    e.preventDefault();
    if (!performedOn) { setError("Pick the PMS date."); return; }
    if (performedOn > todayISO()) { setError("The PMS date cannot be in the future."); return; }
    if (next && next <= performedOn) { setError("The next PMS date must be after the PMS date."); return; }
    const rows = checks.filter((c) => c.item.trim());
    if (rows.length === 0) { setError("Add at least one inspection item."); return; }
    setBusy(true); setError("");
    try {
      const res = await api(`/admin/inventory/${a.id}/pm`, { method: "POST", body: JSON.stringify({
        performed_on: performedOn, next_pm_date: next || null, reference_no: reference.trim() || null, performed_by: by || null, noted_by: notedBy.trim() || null,
        snapshot: Object.fromEntries(Object.entries(snapshot).map(([k, v]) => [k, v.trim() || null])),
        checklist: rows.map((c) => ({ item: c.item.trim(), result: c.result, remarks: c.remarks.trim() || null })),
        notes: notes.trim() || null, serviced_signature: bySig, noted_signature: notedSig,
      }) });
      await onSaved?.(res.report_id);
      onClose();
    } catch (err) { setError(err.message); setBusy(false); }
  }

  const ident = (k, text, extra = {}) => <label className={label}>{text}<Input value={snapshot[k]} onChange={setSnap(k)} maxLength={150} {...extra} /></label>;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="pmr-desc" className={cn(SCROLL_DIALOG, "max-w-3xl")}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3"><TitleTile icon={CalendarCheck} />
            <div className="min-w-0"><DialogTitle className="leading-tight">Preventive Maintenance Report</DialogTitle>
              <DialogDescription id="pmr-desc" className="mt-1">{[a.brand || a.name, a.asset_tag, a.department].filter(Boolean).join(" · ")}</DialogDescription></div></div>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody>
            <DialogSection title="Equipment identification" description="Filled in from the inventory. Change anything that is different on the report.">
              <div className="grid gap-3 sm:grid-cols-2">
                {ident("equipment", "Equipment")}{ident("department", "Department")}
                {ident("manufacturer", "Manufacturer")}{ident("serial_number", "Serial number")}
                {ident("brand_model", "Brand / Model")}
                <label className={label}>PMS date<Input type="date" value={performedOn} max={todayISO()} onChange={(e) => setPerformedOn(e.target.value)} /></label>
                {ident("gsd_number", "GSD number")}
                <label className={label}>Next PMS date<Input type="date" value={next} min={performedOn ? addDaysISO(performedOn, 1) : undefined} onChange={(e) => { setNextTouched(true); setNextOn(e.target.value); }} /></label>
                {ident("asset_number", "Asset number")}
                <label className={label}>Reference no. <span className="font-normal text-slate-400">(auto if blank)</span><Input value={reference} onChange={(e) => setReference(e.target.value)} maxLength={40} placeholder="PM-2026-00001" /></label>
              </div>
            </DialogSection>

            <DialogSection title="Preventive maintenance checklist">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>{fails > 0 ? <b className="text-rose-600">{fails} failed. The report will be marked "Needs repair".</b> : "Everything is set to Pass. Change what did not pass."}</span>
                <button type="button" onClick={() => setChecks((l) => l.map((c) => ({ ...c, result: "Pass" })))} className="font-semibold text-sky-700 hover:underline">Mark all Pass</button>
              </div>
              <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {checks.map((c, i) => (
                  <div key={i} className="grid gap-2 px-3 py-2.5 sm:grid-cols-[minmax(0,1.3fr)_auto_minmax(0,1fr)_auto] sm:items-center">
                    <Input value={c.item} onChange={(e) => setCheck(i, { item: e.target.value })} maxLength={120} aria-label={`Item ${i + 1}`} placeholder="Inspection and test" className="h-9 text-[13px] font-medium" />
                    <div role="radiogroup" aria-label={`Result for ${c.item || `item ${i + 1}`}`} className="inline-flex overflow-hidden rounded-lg border border-slate-200">
                      {CHECK_RESULTS.map((r) => <button key={r} type="button" role="radio" aria-checked={c.result === r} onClick={() => setCheck(i, { result: r })} className={cn("px-3 py-1.5 text-xs font-semibold transition", c.result === r ? RESULT_STYLE[r] : "bg-white text-slate-500 hover:bg-slate-50")}>{r}</button>)}
                    </div>
                    <Input value={c.remarks} onChange={(e) => setCheck(i, { remarks: e.target.value })} maxLength={200} aria-label={`Remarks for item ${i + 1}`} placeholder="Remarks (e.g. Win 10, no update · 92 Mbps)" className="h-9 text-[13px]" />
                    <button type="button" onClick={() => setChecks((l) => l.filter((_, j) => j !== i))} aria-label="Remove item" title="Remove item" className="grid h-8 w-8 place-items-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"><X size={14} /></button>
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => setChecks((l) => [...l, { item: "", result: "Pass", remarks: "" }])} disabled={checks.length >= 30} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"><Plus size={13} /> Add item</button>
            </DialogSection>

            <DialogSection title="Remarks / recommendation">
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={1000} className="resize-none" aria-label="Remarks or recommendation" placeholder="Findings and what to do next…" />
            </DialogSection>

            <DialogSection title="Sign-off">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-3">
                  <label className={label}>Serviced by <span className="font-normal text-slate-400">(IT technical personnel)</span>
                    <Select value={by || undefined} onValueChange={setBy}><SelectTrigger aria-label="Serviced by"><SelectValue placeholder="Select your name" /></SelectTrigger><SelectContent>{itNames.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent></Select></label>
                  <SignaturePad label="Signature" onChange={setBySig} />
                </div>
                <div className="space-y-3">
                  <label className={label}>Noted by <span className="font-normal text-slate-400">(department head / end-user)</span><Input value={notedBy} onChange={(e) => setNotedBy(e.target.value)} maxLength={120} placeholder="Full name" /></label>
                  <SignaturePad label="Signature" onChange={setNotedSig} />
                </div>
              </div>
            </DialogSection>
            {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
          </DialogBody>
          <DialogFooter className={cn(FOOTER_BAR, "sm:justify-end")}>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save report"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
