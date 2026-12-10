import React, { useMemo, useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { downloadBiomedReport, workOrdersForMonth } from "@/lib/biomedReport";

const KEY = "srp_biomed_signatories";
const DEFAULTS = { preparedBy: "Felipe D. De Jesus Jr.", preparedByTitle: "Medical Equipment Technician III", approvedBy: "Engr. Joshua Anthony L. Palaad", approvedByTitle: "Head, Property Management Department" };
const load = () => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return DEFAULTS; } };
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const label = "text-xs font-medium text-neutral-600";

/** Choose the month and signatories, then download the Corrective Maintenance Summary (.xlsx). */
export function BiomedReportDialog({ reports, onClose, notify }) {
  const [month, setMonth] = useState(thisMonth());
  const [sig, setSig] = useState(load);
  const [busy, setBusy] = useState(false);
  const [year, mon] = month.split("-").map(Number);
  const count = useMemo(() => (month ? workOrdersForMonth(reports, year, mon - 1).length : 0), [reports, month]);
  const set = (k) => (e) => setSig((s) => ({ ...s, [k]: e.target.value }));

  async function generate() {
    if (!month || busy) return;
    setBusy(true);
    try {
      localStorage.setItem(KEY, JSON.stringify(sig));
      const n = await downloadBiomedReport({ reports, year, month: mon - 1, ...sig });
      notify?.(`Report generated: ${n} work order${n === 1 ? "" : "s"}.`);
      onClose();
    } catch (e) { notify?.(e.message || "Could not generate the report.", "error"); setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent aria-describedby="biomed-report-desc" className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><FileSpreadsheet size={18} className="text-brand" /> Bio-Med work order summary</DialogTitle>
          <DialogDescription id="biomed-report-desc">Corrective Maintenance Summary Report (.xlsx) for the work orders filed in the chosen month.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <div className={label}>Month</div>
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="mt-1 h-10" />
            <p className={`mt-1 text-xs ${count ? "text-neutral-500" : "text-amber-700"}`}>{count ? `${count} work order${count === 1 ? "" : "s"} filed this month.` : "No Bio-Med work orders were filed in this month."}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><div className={label}>Prepared by</div><Input value={sig.preparedBy} onChange={set("preparedBy")} className="mt-1 h-10" /></div>
            <div><div className={label}>Position</div><Input value={sig.preparedByTitle} onChange={set("preparedByTitle")} className="mt-1 h-10" /></div>
            <div><div className={label}>Approved by</div><Input value={sig.approvedBy} onChange={set("approvedBy")} className="mt-1 h-10" /></div>
            <div><div className={label}>Position</div><Input value={sig.approvedByTitle} onChange={set("approvedByTitle")} className="mt-1 h-10" /></div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={generate} disabled={!month || !count || busy}>{busy ? "Generating…" : "Generate Excel"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
