import React, { useState } from "react";
import { PackageCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DialogBody, DialogSection, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { fmtDate } from "@/lib/format";
import { PRIORITY_STYLE, REQUEST_STATUS_STYLE, STATUS_HINT } from "@/lib/itemRequests";
import { cn } from "@/lib/utils";

const Fact = ({ label, children }) => <div><dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{label}</dt><dd className="mt-0.5 text-sm text-slate-900">{children || <span className="text-slate-400">—</span>}</dd></div>;
const FINAL = ["In PPMP", "Fulfilled", "Cancelled"];

/** IT: read one request and approve (with how many), reject (with a reason) or put it back to pending. onReview(payload) must throw on failure. */
export function ItemRequestReviewDialog({ request: r, canEdit, onClose, onReview }) {
  const editable = canEdit && !FINAL.includes(r.status);
  const [qty, setQty] = useState(String(r.approved_quantity || r.quantity));
  const [note, setNote] = useState(r.review_note || "");
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");

  async function decide(status) {
    const n = Number(qty);
    if (status === "Approved" && (!Number.isInteger(n) || n < 1 || n > r.quantity)) { setError(`Approve between 1 and ${r.quantity}.`); return; }
    if (status === "Rejected" && note.trim().length < 5) { setError("Tell the department why it is not approved."); return; }
    setBusy(status); setError("");
    try { await onReview({ status, approved_quantity: status === "Approved" ? n : null, review_note: note.trim() || null }); onClose(); }
    catch (e) { setError(e.message); setBusy(null); }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="irr-desc" className={cn(SCROLL_DIALOG, "max-w-2xl")}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3"><TitleTile icon={PackageCheck} />
            <div className="min-w-0"><DialogTitle className="leading-tight">{r.item_name}</DialogTitle>
              <DialogDescription id="irr-desc" className="mt-1"><span className="font-mono">{r.reference}</span> · {r.department} · {r.requester}</DialogDescription></div></div>
        </DialogHeader>
        <DialogBody>
          <div className="flex flex-wrap items-center gap-2"><span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${REQUEST_STATUS_STYLE[r.status]}`}>{r.status}</span><span className="text-xs text-slate-500">{STATUS_HINT[r.status]}</span></div>
          <DialogSection title="Request">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
              <Fact label="Type">{r.category}</Fact>
              <Fact label="Asked for">{r.quantity}</Fact>
              <Fact label="Department has now">{r.on_hand == null ? "" : `${r.on_hand} in the inventory`}</Fact>
              <Fact label="Priority"><span className={PRIORITY_STYLE[r.priority]}>{r.priority}</span></Fact>
              <Fact label="Sent">{fmtDate(r.created_at)}</Fact>
              <Fact label="Specification">{r.specification}</Fact>
            </dl>
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3"><div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Why it is needed</div><p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{r.reason}</p></div>
          </DialogSection>
          {editable ? (
            <DialogSection title="Your decision" description="Approved requests show up in the PPMP suggestions so they can be planned and budgeted.">
              <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                <label className="block space-y-1.5 text-sm font-medium text-slate-700">Approve how many?<Input type="number" inputMode="numeric" min={1} max={r.quantity} value={qty} onChange={(e) => setQty(e.target.value)} /></label>
                <label className="block space-y-1.5 text-sm font-medium text-slate-700">Note to the department <span className="font-normal text-slate-400">(required if rejected)</span><Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className="resize-none" /></label>
              </div>
            </DialogSection>
          ) : (r.review_note || r.reviewed_by) && (
            <DialogSection title="Decision"><p className="text-sm text-slate-800"><b className="font-semibold">{r.reviewed_by}</b>{r.reviewed_at ? ` · ${fmtDate(r.reviewed_at)}` : ""}{r.approved_quantity ? ` · approved ${r.approved_quantity}` : ""}</p>{r.review_note && <p className="mt-1 text-sm text-slate-600">{r.review_note}</p>}</DialogSection>
          )}
          {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
        </DialogBody>
        <DialogFooter className={cn(FOOTER_BAR, "sm:justify-end")}>
          <Button type="button" variant="outline" onClick={onClose} disabled={!!busy}>Close</Button>
          {editable && r.status !== "Pending" && <Button type="button" variant="outline" onClick={() => decide("Pending")} disabled={!!busy}>{busy === "Pending" ? "Saving…" : "Back to pending"}</Button>}
          {editable && r.status !== "Rejected" && <Button type="button" variant="outline" onClick={() => decide("Rejected")} disabled={!!busy} className="border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700">{busy === "Rejected" ? "Saving…" : "Reject"}</Button>}
          {editable && <Button type="button" onClick={() => decide("Approved")} disabled={!!busy}>{busy === "Approved" ? "Saving…" : r.status === "Approved" ? "Update approval" : "Approve"}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
