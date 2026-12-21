import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { todayISO } from "@/lib/borrow";
import { PM_RESULTS } from "@/lib/inventory";

/** Record a preventive maintenance visit for one or many units. onSave(payload) must throw on failure; the message is shown here. */
export function InventoryPmDialog({ assets, onClose, onSave }) {
  const [performedOn, setPerformedOn] = useState(todayISO());
  const [by, setBy] = useState("");
  const [result, setResult] = useState("Good");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const many = assets.length > 1;

  async function submit(e) {
    e.preventDefault();
    if (!performedOn) { setError("Pick the date the maintenance was done."); return; }
    if (performedOn > todayISO()) { setError("The date cannot be in the future."); return; }
    setBusy(true); setError("");
    try { await onSave({ performed_on: performedOn, performed_by: by.trim() || null, result, notes: notes.trim() || null }); onClose(); }
    catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="pm-desc" className="max-w-md">
        <DialogHeader>
          <DialogTitle>{many ? `Log PM for ${assets.length} units` : "Log preventive maintenance"}</DialogTitle>
          <DialogDescription id="pm-desc">{many ? "The same date, result and notes are saved for every selected unit." : [assets[0].brand || assets[0].name, assets[0].asset_tag, assets[0].department].filter(Boolean).join(" · ")}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium text-slate-700">Date done<Input type="date" value={performedOn} max={todayISO()} onChange={(e) => setPerformedOn(e.target.value)} /></label>
            <label className="space-y-1.5 text-sm font-medium text-slate-700">Result
              <Select value={result} onValueChange={setResult}><SelectTrigger aria-label="Result"><SelectValue /></SelectTrigger><SelectContent>{PM_RESULTS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select>
            </label>
          </div>
          <label className="block space-y-1.5 text-sm font-medium text-slate-700">Done by <span className="font-normal text-slate-400">(optional, defaults to you)</span><Input value={by} onChange={(e) => setBy(e.target.value)} maxLength={120} placeholder="Name of the IT staff" /></label>
          <label className="block space-y-1.5 text-sm font-medium text-slate-700">Notes <span className="font-normal text-slate-400">(optional)</span><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} maxLength={1000} className="resize-none" placeholder="Cleaned, updated OS, replaced thermal paste…" /></label>
          {result === "Needs repair" && <p className="text-xs text-amber-700">This does not change the unit's status. Set it to Under repair or Defective in Edit if needed.</p>}
          {error && <p role="alert" className="text-xs font-medium text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save PM"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
