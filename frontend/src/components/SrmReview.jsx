import React, { useState } from "react";
import { ArrowLeft, ClipboardCheck, Printer } from "lucide-react";
import { api, apiBlob } from "@/lib/api";
import { SECTIONS, IT_SECTION } from "@/lib/srmForm";
import { printSrm } from "@/lib/srmPrint";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { SrmAttachments } from "@/components/SrmAttachments";
import { Field, STATUS_STYLE, filled } from "@/components/SrmFields";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { FormField } from "@/components/FormField";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DialogBody, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";

const text = (v) => [].concat(v || []).join(", ");

function Answer({ f, value }) {
  if (f.type === "rows") {
    const list = (value || []).filter((row) => filled(Object.values(row)));
    return <div className="col-span-full"><div className="mb-2 text-xs font-semibold text-slate-500">{f.label}</div>
      <div className="overflow-x-auto rounded-lg border border-slate-200"><table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs text-slate-500"><tr>{f.cols.map((c) => <th key={c.k} className="px-3 py-2 font-semibold">{c.label}</th>)}</tr></thead>
        <tbody>{list.map((row, i) => <tr key={i} className="border-t border-slate-100 align-top">{f.cols.map((c) => <td key={c.k} className="whitespace-pre-wrap px-3 py-2">{text(row[c.k]) || "—"}</td>)}</tr>)}</tbody>
      </table></div></div>;
  }
  return <div><div className="text-xs font-semibold text-slate-500">{f.label}</div><div className="mt-0.5 whitespace-pre-wrap break-words text-sm text-slate-900">{text(value)}</div></div>;
}

/** What IT sees: the whole request as a read-only document, with the decision panel beside it. */
export function SrmReview({ record, canReview, notify, onClose }) {
  const [it, setIt] = useState(record.it || {});
  const [status, setStatus] = useState(record.status);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [decision, setDecision] = useState(record.status);
  const d = record.data;
  const files = (record.files || []).map((f) => ({ ...f, key: f.id, saved: true }));
  // Checklist and signature names are only for the printout.
  const pages = SECTIONS.filter((s) => !["14", "16"].includes(s.id));
  const setRemark = (id, v) => setIt((old) => ({ ...old, section_remarks: { ...old.section_remarks, [id]: v } }));

  async function decide(next) {
    if (["Returned", "Deferred", "Not recommended"].includes(next) && !filled(it.remarks) && !filled(Object.values(it.section_remarks || {}))) return notify("Add a remark on a section or in “Final remarks / conditions” first.", "error");
    setBusy(true);
    try {
      const res = await api(`/admin/system-requests/${record.id}`, { method: "PATCH", body: JSON.stringify({ status: next, it }) });
      setIt(res.data.it); // may pangalan at petsa nang galing sa server
      setStatus(next);
      setOpen(false);
      notify(next === status ? "Review notes saved." : `Request marked as ${next}.`);
    } catch (e) { notify(e.message, "error"); }
    finally { setBusy(false); }
  }
  async function download(f) {
    try {
      const url = URL.createObjectURL(await apiBlob(`/system-requests/${record.id}/files/${f.id}`));
      Object.assign(document.createElement("a"), { href: url, download: f.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { notify(e.message, "error"); }
  }

  return <div className="page-shell">
    <PageHeader icon={ClipboardCheck} title={record.title} description={`${record.reference} · ${record.department}`} meta={<Badge className={STATUS_STYLE[status]}>{status}</Badge>}
      action={<div className="flex gap-2"><Button size="sm" variant="outline" onClick={onClose}><ArrowLeft size={16} /> Back to queue</Button><Button size="sm" variant="outline" onClick={() => printSrm({ ...record, status, it })}><Printer size={16} /> Print</Button><Button size="sm" onClick={() => { setDecision(status); setOpen(true); }}><ClipboardCheck size={15} /> {canReview ? "Review" : "IT review"}</Button></div>} />

    <div className="mt-4 space-y-4">
        <dl className="grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-4">
          {[["Requested by", d.prepared_by], ["Request type", d.type === "Other" ? d.type_other || "Other" : d.type], ["Urgency", d.urgency], ["Date prepared", d.date]].map(([k, v]) => <div key={k} className="bg-white p-4"><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-1 text-sm font-semibold text-slate-900">{v || "—"}</dd></div>)}
        </dl>
        {pages.map((s) => {
          const answers = s.fields.filter((f) => f.k !== "title" && filled(d[f.k]));
          return <SectionCard key={s.id} title={s.id === "details" ? s.title : `${s.id}. ${s.title}`} contentClassName="grid gap-4 p-5 md:grid-cols-2">
            {answers.map((f) => <Answer key={f.k} f={f} value={d[f.k]} />)}
            {s.id === "13" && <SrmAttachments files={files} canEdit={false} onDownload={download} />}
            {!answers.length && s.id !== "13" && <p className="col-span-full text-sm text-slate-400">No answer.</p>}
            {(canReview || it.section_remarks?.[s.id]) && <div className="col-span-full rounded-lg border border-amber-200 bg-amber-50/60 p-3">
              <label htmlFor={`remark-${s.id}`} className="mb-1.5 block text-xs font-semibold text-amber-800">Remarks for the requester</label>
              <Textarea id={`remark-${s.id}`} rows={2} maxLength={1000} disabled={!canReview} placeholder="Leave blank if nothing to change." value={it.section_remarks?.[s.id] || ""} onChange={(e) => setRemark(s.id, e.target.value)} />
            </div>}
          </SectionCard>;
        })}
    </div>

    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className={`${SCROLL_DIALOG} max-w-3xl`}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3"><TitleTile icon={ClipboardCheck} /><div>
            <DialogTitle>IT review</DialogTitle>
            <DialogDescription>{canReview ? `${record.reference}. Section remarks are saved together with this review.` : "View only access."}</DialogDescription>
          </div></div>
        </DialogHeader>
        <DialogBody className="space-y-5">
          <FormField label="Decision">
            <ToggleGroup aria-label="Decision" disabled={!canReview} value={decision} onValueChange={setDecision} items={["Submitted", "Under review", "Approved", "Returned", "Deferred", "Not recommended"].filter((x) => x !== "Submitted" || status === "Submitted").map((x) => ({ value: x, label: x }))} />
          </FormField>
          <div className="grid gap-4 md:grid-cols-2">
            {IT_SECTION.fields.map((f) => <Field key={f.k} f={f} name={`it-${f.k}`} disabled={!canReview} value={it[f.k]} onChange={(v) => setIt((old) => ({ ...old, [f.k]: v }))} />)}
          </div>
        </DialogBody>
        <DialogFooter className={FOOTER_BAR}>
          <Button size="sm" variant="outline" onClick={() => setOpen(false)}>Close</Button>
          {canReview && <Button size="sm" disabled={busy} onClick={() => decide(decision)}>{busy ? "Saving…" : "Save review"}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
}
