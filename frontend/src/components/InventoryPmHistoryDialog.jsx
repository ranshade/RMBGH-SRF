import React from "react";
import { CalendarCheck, FileText, History } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DialogBody, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { fmtDay } from "@/lib/borrow";
import { PM_STYLE, pmEvery, pmInfo, pmText } from "@/lib/inventory";
import { cn } from "@/lib/utils";

/** Every PMS ever done on one unit, newest first, each one openable and printable. */
export function InventoryPmHistoryDialog({ asset: a, reports, onClose, onView, onNew }) {
  const pm = pmInfo(a);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby="pmh-desc" className={cn(SCROLL_DIALOG, "max-w-2xl")}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3"><TitleTile icon={History} />
            <div className="min-w-0"><DialogTitle className="leading-tight">PMS history</DialogTitle>
              <DialogDescription id="pmh-desc" className="mt-1">{[a.brand || a.name, a.brand_model, a.asset_tag, a.department].filter(Boolean).join(" · ")}</DialogDescription></div></div>
        </DialogHeader>
        <DialogBody>
          <div className="mb-4 grid gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-sm sm:grid-cols-4">
            <div><div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Schedule</div><div className="mt-0.5 font-medium">{a.pm_interval_months ? `Every ${pmEvery(a.pm_interval_months)}` : "No schedule"}</div></div>
            <div><div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">PMS done</div><div className="mt-0.5 font-medium">{reports.length}</div></div>
            <div><div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Last PMS</div><div className="mt-0.5 font-medium">{a.last_pm_at ? fmtDay(a.last_pm_at) : "Never"}</div></div>
            <div><div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Next PMS</div><div className="mt-0.5 flex flex-wrap items-center gap-1.5 font-medium">{a.next_pm_due ? <>{fmtDay(a.next_pm_due)} <Badge className={PM_STYLE[pm.state]}>{pmText(pm)}</Badge></> : "—"}</div></div>
          </div>

          {reports.length === 0 ? <p className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center text-sm text-slate-400">No PMS has been done on this unit yet.</p> : (
            <ol className="relative space-y-3 border-l-2 border-slate-200 pl-5">
              {reports.map((r) => (
                <li key={r.id} className="relative">
                  <span className={`absolute -left-[27px] top-4 h-3 w-3 rounded-full border-2 border-white ${r.result === "Good" ? "bg-emerald-500" : "bg-amber-500"}`} />
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-slate-900">{fmtDay(r.performed_on)} <Badge className={r.result === "Good" ? PM_STYLE.ok : PM_STYLE.soon}>{r.result}</Badge></div>
                        <div className="mt-0.5 font-mono text-xs text-slate-500">{r.reference_no}</div>
                      </div>
                      <Button size="sm" variant="outline" onClick={() => onView(r.id)} className="gap-1.5 rounded-lg"><FileText size={13} /> View / Print</Button>
                    </div>
                    <dl className="mt-2.5 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                      <div><dt className="inline text-slate-500">Serviced by: </dt><dd className="inline font-medium">{r.performed_by}</dd></div>
                      <div><dt className="inline text-slate-500">Noted by: </dt><dd className="inline font-medium">{r.noted_by || "—"}</dd></div>
                      <div><dt className="inline text-slate-500">Checklist: </dt><dd className="inline font-medium">{r.has_report ? <><span className="text-emerald-700">{r.pass} pass</span>{r.fail > 0 && <> · <span className="text-rose-600">{r.fail} fail</span></>}</> : <span className="text-slate-400">Quick log (no checklist)</span>}</dd></div>
                      <div><dt className="inline text-slate-500">Next PMS: </dt><dd className="inline font-medium">{r.next_pm_date ? fmtDay(r.next_pm_date) : "—"}</dd></div>
                    </dl>
                    {r.failed_items?.length > 0 && <p className="mt-2 text-sm text-rose-700"><b className="font-semibold">Failed:</b> {r.failed_items.join(", ")}</p>}
                    {r.notes && <p className="mt-2 whitespace-pre-wrap rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700"><b className="font-semibold text-slate-600">Remarks: </b>{r.notes}</p>}
                  </div>
                </li>
              ))}
            </ol>
          )}
        </DialogBody>
        <DialogFooter className={cn(FOOTER_BAR, "sm:justify-end")}>
          <Button variant="outline" onClick={onClose}>Close</Button>
          {a.status !== "Disposed" && onNew && <Button onClick={onNew} className="gap-2"><CalendarCheck size={15} /> New PM report</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
