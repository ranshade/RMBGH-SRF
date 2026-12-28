import React, { useState } from "react";
import { PackageCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { FormAlert } from "@/components/FormField";
import { fmtDate, fmtTime } from "@/lib/format";
import { fmtDay } from "@/lib/borrow";
import { useSubmit } from "@/lib/useSubmit";
import { cn } from "@/lib/utils";

function Detail({ label, children }) {
  return <div className="min-w-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-0.5 break-words text-sm font-medium text-slate-900">{children || "—"}</dd></div>;
}
const stamp = (iso) => (iso ? `${fmtDate(iso)} · ${fmtTime(iso)}` : null);
const STEP_LABEL = { Approved: "Approved", Rejected: "Disapproved", Borrowed: "Released to borrower", Returned: "Returned", Cancelled: "Cancelled" };
const DOT = { Approved: "bg-emerald-500", Rejected: "bg-rose-500", Borrowed: "bg-sky-500", Returned: "bg-indigo-500", Cancelled: "bg-slate-400", Requested: "bg-slate-400" };
// What the approver is asked to write for the next step.
const NOTE = {
  Pending: { hint: "Optional when approving. Required when rejecting. The borrower sees this.", placeholder: "e.g. Please pick it up at the IT Office, 2nd floor." },
  Approved: { hint: "Optional. The borrower sees this.", placeholder: "e.g. Released with the charger and carrying bag." },
  Borrowed: { hint: "Optional. Kept with the request.", placeholder: "e.g. Returned in good condition." },
};

/**
 * One borrow request. staff = IT admin view (approve / reject / release / return, each with remarks),
 * otherwise the borrower view (cancel). onAction(status, remarks) and onCancel() must throw on failure.
 */
export function BorrowDetailDialog({ request, staff, onClose, onAction, onCancel }) {
  const { busy, serverError, run } = useSubmit(() => {});
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const r = request;
  const canAct = staff && ["Pending", "Approved", "Borrowed"].includes(r.status);

  const act = (status) => {
    const text = note.trim();
    if (status === "Rejected" && !text) { setNoteError("Write why you are disapproving. The borrower will see it."); return; }
    setNoteError("");
    return run(async () => { await onAction(status, text); setNote(""); });
  };

  // The whole story: who did what, when, and what they wrote.
  const events = r.events || [];
  const steps = [{ key: "requested", status: "Requested", label: "Requested", by: r.borrower, at: r.created_at, remarks: null }, ...(events.length
    ? events.map((e, i) => ({ key: `${e.status}-${i}`, status: e.status, label: STEP_LABEL[e.status] || e.status, by: e.by, at: e.at, remarks: e.remarks }))
    : [["Approved", r.approved_at], ["Borrowed", r.borrowed_at], ["Returned", r.returned_at]].filter(([, at]) => at).map(([s, at]) => ({ key: s, status: s, label: STEP_LABEL[s], by: r.handled_by, at, remarks: null })))];
  const legacyNote = !events.length && r.remarks ? r.remarks : null;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="borrow-detail-desc" className="max-h-[92dvh] max-w-xl overflow-y-auto">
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
            {legacyNote && <div className="sm:col-span-2"><Detail label={r.status === "Rejected" ? "Reason for disapproval" : "IT remarks"}><span className="whitespace-pre-wrap font-normal">{legacyNote}</span></Detail></div>}
          </dl>

          <ol aria-label="History" className="space-y-0">
            {steps.map((s, i) => (
              <li key={s.key} className="relative flex gap-3 pb-4 last:pb-0">
                {i < steps.length - 1 && <span aria-hidden className="absolute left-[5px] top-3 h-full w-px bg-slate-200" />}
                <span className={cn("relative mt-1.5 size-[11px] shrink-0 rounded-full ring-4 ring-white", DOT[s.status] || "bg-slate-400")} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-x-2 text-sm"><span className="font-semibold text-slate-900">{s.label}</span><span className="text-xs text-slate-500">{[s.by && `by ${s.by}`, stamp(s.at)].filter(Boolean).join(" · ")}</span></div>
                  {s.remarks && <p className={cn("mt-1.5 whitespace-pre-wrap break-words rounded-lg border px-3 py-2 text-sm", s.status === "Rejected" ? "border-rose-200 bg-rose-50/70 text-rose-900" : "border-slate-200 bg-slate-50 text-slate-700")}><span className="mr-1 text-[11px] font-semibold uppercase tracking-wide opacity-70">Remarks</span><br />{s.remarks}</p>}
                </div>
              </li>
            ))}
          </ol>

          {canAct && (
            <div className={cn("space-y-1.5", rejecting && "rounded-lg border border-rose-200 bg-rose-50/50 p-3")}>
              <label htmlFor="borrow-note" className="text-sm font-medium text-slate-800">{rejecting ? <>Reason for disapproval <span className="text-rose-500">*</span></> : <>Remarks <span className="font-normal text-slate-400">(optional)</span></>}</label>
              <Textarea id="borrow-note" value={note} onChange={(e) => { setNote(e.target.value); if (noteError) setNoteError(""); }} rows={2} maxLength={500} aria-invalid={noteError ? true : undefined} className={cn("resize-none", noteError && "border-rose-300")} placeholder={rejecting ? "e.g. The unit is reserved for another activity on that date." : NOTE[r.status].placeholder} />
              <div className="flex items-center justify-between gap-3 text-xs"><span className={noteError ? "font-medium text-rose-600" : "text-slate-500"} role={noteError ? "alert" : undefined}>{noteError || (rejecting ? "The borrower will see this reason." : NOTE[r.status].hint)}</span><span className="tabular-nums text-slate-400">{note.length}/500</span></div>
            </div>
          )}

          {confirmCancel && (
            <div className="space-y-3 rounded-xl border border-rose-200 bg-rose-50/40 p-4">
              <p className="text-sm text-slate-700">Cancel this borrow request? This cannot be undone.</p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" size="sm" onClick={() => setConfirmCancel(false)} disabled={busy}>Keep request</Button>
                <Button variant="destructive" size="sm" disabled={busy} onClick={() => run(async () => { await onCancel(); setConfirmCancel(false); })}>{busy ? "Cancelling…" : "Yes, cancel request"}</Button>
              </div>
            </div>
          )}

          <FormAlert>{serverError}</FormAlert>

          {!confirmCancel && (
            <DialogFooter className="mt-2">
              <Button variant="outline" onClick={rejecting ? () => { setRejecting(false); setNoteError(""); } : onClose}>{rejecting ? "Back" : "Close"}</Button>
              {rejecting && <Button variant="destructive" disabled={busy} onClick={() => act("Rejected")}>{busy ? "Saving…" : "Confirm disapproval"}</Button>}
              {!rejecting && staff && ["Pending", "Approved"].includes(r.status) && <Button variant="outline" className="border-rose-200 text-rose-600 hover:bg-rose-50" disabled={busy} onClick={() => setRejecting(true)}>Disapprove</Button>}
              {!rejecting && staff && r.status === "Pending" && <Button variant="primary" disabled={busy} onClick={() => act("Approved")}>{busy ? "Saving…" : "Approve"}</Button>}
              {!rejecting && staff && r.status === "Approved" && <Button variant="primary" disabled={busy} onClick={() => act("Borrowed")}>{busy ? "Saving…" : "Release item"}</Button>}
              {staff && r.status === "Borrowed" && <Button variant="success" disabled={busy} onClick={() => act("Returned")}>{busy ? "Saving…" : "Mark as returned"}</Button>}
              {!staff && ["Pending", "Approved"].includes(r.status) && <Button variant="outline" className="border-rose-200 text-rose-600 hover:bg-rose-50" onClick={() => setConfirmCancel(true)}>Cancel request</Button>}
            </DialogFooter>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
