import React, { useEffect, useRef, useState } from "react";
import { Printer } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DialogBody, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG } from "@/components/DialogParts";
import { api } from "@/lib/api";
import { reportHtml } from "@/lib/pmReport";
import { cn } from "@/lib/utils";

/** Shows one saved report exactly as the paper form and prints it (or saves it as PDF from the print window). */
export function InventoryPmReportViewer({ id, onClose }) {
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const frame = useRef(null);
  useEffect(() => { let live = true; api(`/admin/inventory/pm/${id}`).then((r) => live && setReport(r.data)).catch((e) => live && setError(e.message)); return () => { live = false; }; }, [id]);
  const print = () => { const w = frame.current?.contentWindow; if (w) { w.focus(); w.print(); } };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby="pmv-desc" className={cn(SCROLL_DIALOG, "max-w-4xl")}>
        <DialogHeader className={HEADER_BAR}>
          <DialogTitle>Preventive Maintenance Report{report?.reference_no ? ` · ${report.reference_no}` : ""}</DialogTitle>
          <DialogDescription id="pmv-desc">Print it for signing, or choose "Save as PDF" in the print window.</DialogDescription>
        </DialogHeader>
        <DialogBody className="bg-slate-100">
          {error ? <p role="alert" className="text-sm font-medium text-rose-600">{error}</p> : !report ? <p className="text-sm text-slate-500">Loading…</p> : (
            <iframe ref={frame} title="Preventive maintenance report" srcDoc={reportHtml(report)} className="h-[68vh] w-full rounded-lg border border-slate-200 bg-white" />
          )}
        </DialogBody>
        <DialogFooter className={cn(FOOTER_BAR, "sm:justify-end")}>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={print} disabled={!report} className="gap-2"><Printer size={15} /> Print</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
