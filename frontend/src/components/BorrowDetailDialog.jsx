import React, { useState } from "react";
import { PackageCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FormAlert, FormField } from "@/components/FormField";
import { fmtDate, fmtTime } from "@/lib/format";
import { fmtDay } from "@/lib/borrow";
import { useSubmit } from "@/lib/useSubmit";
import { maxLength, required, useForm } from "@/lib/validation";

function Detail({ label, children }) {
  return <div className="min-w-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-0.5 break-words text-sm font-medium text-slate-900">{children || "—"}</dd></div>;
}
const stamp = (iso) => (iso ? `${fmtDate(iso)} · ${fmtTime(iso)}` : null);

/**
 * One borrow request. staff = IT admin view (approve / reject / release / return),
 * otherwise the borrower view (cancel). onAction(status, remarks) and onCancel() must throw on failure.
 */
export function BorrowDetailDialog({ request, staff, onClose, onAction, onCancel }) {
  const { busy, serverError, run } = useSubmit(() => {});
  const [mode, setMode] = useState(null); // null | 'reject' | 'cancel'
  const reject = useForm({ remarks: "" }, () => ({ remarks: [required("Reason"), maxLength("Reason", 500)] }));
  const r = request;
  const act = (status, remarks) => run(async () => { await onAction(status, remarks); setMode(null); });
  const submitReject = reject.handleSubmit((v) => act("Rejected", v.remarks.trim()));

  const timeline = [["Requested", stamp(r.created_at)], ["Approved", stamp(r.approved_at)], ["Released to borrower", stamp(r.borrowed_at)], ["Returned", stamp(r.returned_at)]].filter(([, when]) => when);

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="borrow-detail-desc" className="max-w-xl">
        <div className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2"><PackageCheck size={18} className="text-brand" /> {r.item.name} × {r.quantity}</DialogTitle>
            <DialogDescription id="borrow-detail-desc" className="flex flex-wrap items-center gap-2"><span className="font-mono text-xs">{r.reference}</span><Badge>{r.status}</Badge>{r.overdue && <Badge>Overdue</Badge>}</DialogDescription>
          </DialogHeader>

          <dl className="grid gap-x-6 gap-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
            <Detail label="Borrower">{r.borrower}{r.department ? ` · ${r.department}` : ""}</Detail>
            <Detail label="Equipment">{r.item.name}{r.item.asset_tag ? ` (${r.item.asset_tag})` : ""}</Detail>
            <Detail label="Date needed">{fmtDay(r.date_needed)}</Detail>
            <Detail label="Return by">{fmtDay(r.expected_return_date)}</Detail>
            <div className="sm:col-span-2"><Detail label="Purpose"><span className="whitespace-pre-wrap font-normal">{r.purpose}</span></Detail></div>
            {r.remarks && <div className="sm:col-span-2"><Detail label={r.status === "Rejected" ? "Reason for rejection" : "IT remarks"}><span className="whitespace-pre-wrap font-normal">{r.remarks}</span></Detail></div>}
          </dl>

          <ol className="space-y-1.5 border-l-2 border-slate-200 pl-4">
            {timeline.map(([label, when]) => <li key={label} className="text-xs text-slate-500"><span className="font-semibold text-slate-700">{label}</span> · {when}</li>)}
            {r.handled_by && <li className="text-xs text-slate-500">Handled by <span className="font-semibold text-slate-700">{r.handled_by}</span></li>}
          </ol>

          {mode === "reject" && (
            <form onSubmit={submitReject} noValidate className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/40 p-4">
              <FormField id="remarks" label="Reason for rejection" required error={reject.shown("remarks")} hint="The borrower will see this.">
                <Textarea {...reject.bind("remarks")} autoFocus rows={2} maxLength={500} className="resize-none bg-white" placeholder="e.g. Item is reserved for an audit." />
              </FormField>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setMode(null)} disabled={busy}>Back</Button>
                <Button type="submit" variant="destructive" size="sm" disabled={busy}>{busy ? "Rejecting…" : "Confirm rejection"}</Button>
              </div>
            </form>
          )}
          {mode === "cancel" && (
            <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/40 p-4">
              <p className="text-sm text-slate-700">Cancel this borrow request? This cannot be undone.</p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setMode(null)} disabled={busy}>Keep request</Button>
                <Button variant="destructive" size="sm" disabled={busy} onClick={() => run(async () => { await onCancel(); setMode(null); })}>{busy ? "Cancelling…" : "Yes, cancel request"}</Button>
              </div>
            </div>
          )}

          <FormAlert>{serverError}</FormAlert>

          {!mode && (
            <DialogFooter className="mt-2">
              <Button variant="outline" onClick={onClose}>Close</Button>
              {staff && r.status === "Pending" && <><Button variant="outline" className="border-rose-200 text-rose-600 hover:bg-rose-50" onClick={() => setMode("reject")}>Reject</Button><Button variant="primary" disabled={busy} onClick={() => act("Approved")}>{busy ? "Saving…" : "Approve"}</Button></>}
              {staff && r.status === "Approved" && <><Button variant="outline" className="border-rose-200 text-rose-600 hover:bg-rose-50" onClick={() => setMode("reject")}>Reject</Button><Button variant="primary" disabled={busy} onClick={() => act("Borrowed")}>{busy ? "Saving…" : "Release item"}</Button></>}
              {staff && r.status === "Borrowed" && <Button variant="success" disabled={busy} onClick={() => act("Returned")}>{busy ? "Saving…" : "Mark as returned"}</Button>}
              {!staff && ["Pending", "Approved"].includes(r.status) && <Button variant="outline" className="border-rose-200 text-rose-600 hover:bg-rose-50" onClick={() => setMode("cancel")}>Cancel request</Button>}
            </DialogFooter>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
