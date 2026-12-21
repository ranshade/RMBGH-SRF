import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, CircleCheck, Clock, Send, X, Image as ImageIcon, ExternalLink, LoaderCircle, Wrench, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/Modal";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AssistedBySelect } from "@/components/AssistedBySelect";
import { ProofGallery } from "@/components/ProofGallery";
import { STATUSES, UNABLE_REASONS as UNABLE_QUICK, categoryOf, chatName, elapsed, fmtDate, fmtMsg } from "@/lib/format";
import { apiBlob } from "@/lib/api";
import { maxLength, required, useForm } from "@/lib/validation";
import { cn } from "@/lib/utils";

export function ReportModal({ report, admin, onClose, onSend, onResolve, onStatus, staff = [], canAssign = false, onAssign, onUpdate, onReportChange }) {
  const [attachmentUrl, setAttachmentUrl] = useState(null);
  const [attachmentError, setAttachmentError] = useState(false);
  const [attachmentLoading, setAttachmentLoading] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [, tick] = useState(0);
  const endRef = useRef(null);
  const resolved = report.status === "Resolved";
  const unable = report.status === "Unable to complete";
  const [unableOpen, setUnableOpen] = useState(false);
  const [unableText, setUnableText] = useState("");
  const [unableError, setUnableError] = useState("");
  const form = useForm({ message: "" }, () => ({ message: [required("Message"), maxLength("Message", 10000)] }));

  /* ---- troubleshooting steps (IT staff write them; the requester can read them) ---- */
  const MAX_STEPS = 5000;
  const serverSteps = report.troubleshooting_steps || "";
  const [steps, setSteps] = useState(serverSteps);
  const [stepsOpen, setStepsOpen] = useState(false);
  const [stepsError, setStepsError] = useState("");
  const [savingSteps, setSavingSteps] = useState(false);
  const stepsRef = useRef(null);
  const lastServerSteps = useRef(serverSteps);
  useEffect(() => { if (steps === lastServerSteps.current) setSteps(serverSteps); lastServerSteps.current = serverSteps; }, [serverSteps]); // pick up server changes unless the user is typing
  const stepsDirty = steps.trim() !== serverSteps.trim();

  async function saveSteps() {
    if (steps.length > MAX_STEPS) { setStepsError(`Troubleshooting steps must be ${MAX_STEPS} characters or fewer.`); return; }
    setStepsError(""); setSavingSteps(true);
    await onUpdate({ troubleshooting_steps: steps.trim() }, "Troubleshooting steps saved.");
    setSavingSteps(false);
  }
  function confirmUnable() {
    const text = unableText.trim();
    if (text.length < 5) { setUnableError("Tell why this request cannot be completed (for example, a broken part)."); return; }
    if (text.length > 1000) { setUnableError("The reason must be 1000 characters or fewer."); return; }
    setUnableError(""); setUnableOpen(false);
    if (unable) onUpdate({ unable_reason: text }, "Reason updated."); else onStatus("Unable to complete", undefined, text);
  }
  function changeStatus(value) {
    if (value === report.status) return;
    if (value === "Unable to complete") { setUnableText(report.unable_reason || ""); setUnableError(""); setUnableOpen(true); return; }
    setUnableOpen(false);
    if (value === "Resolved") {
      const text = steps.trim();
      if (!text) { setStepsOpen(true); setStepsError("Add the troubleshooting steps taken before marking this request as resolved."); requestAnimationFrame(() => stepsRef.current?.focus()); return; }
      if (text.length > MAX_STEPS) { setStepsOpen(true); setStepsError(`Troubleshooting steps must be ${MAX_STEPS} characters or fewer.`); return; }
      setStepsError(""); onStatus(value, stepsDirty ? text : undefined); // unsaved steps are saved together with the status
      return;
    }
    onStatus(value);
  }

  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30000); return () => clearInterval(t); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [report.messages.length]);
  useEffect(() => {
    let active = true; let objectUrl;
    if (!report.screenshot_url || localStorage.getItem("srp_attachment_preview") === "false") { setAttachmentUrl(null); return; }
    setAttachmentLoading(true); setAttachmentError(false);
    apiBlob(report.screenshot_url).then((blob) => { objectUrl = URL.createObjectURL(blob); if (active) setAttachmentUrl(objectUrl); }).catch(() => { if (active) setAttachmentError(true); }).finally(() => { if (active) setAttachmentLoading(false); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [report.screenshot_url]);

  const send = form.handleSubmit(async ({ message }) => {
    if (sending) return;
    setSending(true);
    if (await onSend(message.trim())) form.setValues({ message: "" });
    setSending(false);
  });

  const label = "text-[11px] font-medium text-neutral-500";
  const statusClass = { Open: "border-sky-200 bg-sky-50 text-sky-700", "In progress": "border-amber-200 bg-amber-50 text-amber-700", "Waiting for user": "border-violet-200 bg-violet-50 text-violet-700", "Unable to complete": "border-rose-200 bg-rose-50 text-rose-700", Resolved: "border-emerald-200 bg-emerald-50 text-emerald-700" }[report.status] || "border-neutral-200 bg-neutral-100 text-neutral-700";

  // Admins talk to the requester; requesters talk to the IT staff member who last replied (or is assigned).
  const chatPartner = admin ? report.reporter : chatName(report.chat_partner || report.assignee);
  const messageError = form.shown("message");

  return (
    <Modal onClose={onClose} title={report.title} className="flex h-[min(88vh,850px)] max-w-4xl flex-col gap-0 p-0">
      <div className="flex items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-3">
        <button onClick={onClose} aria-label="Back" className="rounded-md p-1 text-neutral-600 hover:bg-neutral-200"><ChevronLeft size={16} /></button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{report.title}</div>
          <div className="mt-1">
            {admin ? (
              <Select value={report.status} onValueChange={changeStatus}>
                <SelectTrigger aria-label="Request status" className={cn("h-7 w-auto gap-2 rounded-full border px-3 py-0 text-xs font-semibold shadow-none", statusClass)}><SelectValue /></SelectTrigger>
                <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>)}</SelectContent>
              </Select>
            ) : <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${statusClass}`}>{report.status}</span>}
          </div>
        </div>
        {!resolved && !unable && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
            <Clock size={13} /> {elapsed(report.created_at)}
          </span>
        )}
        <button onClick={onClose} aria-label="Close" className="rounded-md p-1 text-neutral-700 hover:bg-neutral-200"><X size={15} /></button>
      </div>

      <div className="space-y-2.5 border-b border-neutral-200 px-4 py-3">
        <div><div className={label}>Request</div><div className="max-h-16 overflow-y-auto whitespace-pre-wrap break-words text-sm">{report.description}</div></div>
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          {categoryOf(report) && <div><div className={label}>Category</div><div className="text-sm">{categoryOf(report)}</div></div>}
          <div><div className={label}>Priority</div><div className="text-sm">{report.severity}</div></div>
          {admin && <div><div className={label}>Reported by</div><div className="text-sm">{report.reporter} · {report.department}</div></div>}
          <div><div className={label}>Filed</div><div className="text-sm">{fmtDate(report.created_at)}</div></div>
        </div>
        {report.screenshot_url && localStorage.getItem("srp_attachment_preview") !== "false" && (
          <div><div className={label}>Attached screenshot</div>
            {attachmentLoading ? <div className="mt-1 flex h-16 items-center gap-2 rounded-lg border border-neutral-200 px-3 text-xs text-neutral-500"><LoaderCircle size={15} className="animate-spin" /> Loading attachment…</div> : attachmentUrl ?
              <button type="button" onClick={() => setPreviewOpen(true)} className="group mt-1 flex w-full items-center gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-2 text-left hover:border-sky-300 hover:bg-sky-50/50"><img src={attachmentUrl} alt="Attached screenshot preview" className="h-16 w-24 rounded-md border border-neutral-200 bg-white object-cover" /><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-neutral-800">View attached screenshot</span><span className="mt-0.5 block text-xs text-neutral-500">Click to open full-size preview</span></span><ExternalLink size={16} className="mr-2 text-sky-700" /></button> : <div className="mt-1 flex items-center gap-3 rounded-lg border border-dashed border-neutral-300 px-3 py-3"><ImageIcon size={20} className="shrink-0 text-neutral-400" /><div className="min-w-0 flex-1"><div className="text-sm font-medium text-neutral-700">Screenshot preview unavailable</div><div className="text-xs text-neutral-500">{attachmentError ? "The attachment could not be loaded. Check that the API route and storage file are available." : "Attachment preview is disabled in Settings."}</div></div></div>}
          </div>
        )}
      </div>

      {unable && !unableOpen && (
        <div className="flex items-start gap-2.5 border-b border-rose-200 bg-rose-50 px-4 py-3 text-rose-800">
          <TriangleAlert size={16} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1"><div className="text-[11px] font-semibold uppercase tracking-wide">Unable to complete</div><p className="mt-0.5 whitespace-pre-wrap break-words text-sm">{report.unable_reason}</p></div>
          {admin && <button type="button" onClick={() => { setUnableText(report.unable_reason || ""); setUnableError(""); setUnableOpen(true); }} className="shrink-0 rounded-md border border-rose-200 bg-white px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100">Edit reason</button>}
        </div>
      )}
      {admin && unableOpen && (
        <div className="space-y-2.5 border-b border-rose-200 bg-rose-50/60 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-800"><TriangleAlert size={14} /> Why can't this request be completed?</div>
          <div className="flex flex-wrap gap-1.5">{UNABLE_QUICK.map((q) => <button key={q} type="button" onClick={() => { setUnableText(q); setUnableError(""); }} className="rounded-full border border-rose-200 bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 transition hover:bg-rose-100">{q}</button>)}</div>
          <Textarea value={unableText} onChange={(e) => { setUnableText(e.target.value); if (unableError) setUnableError(""); }} rows={2} maxLength={1200} aria-label="Reason this request cannot be completed" aria-invalid={unableError ? true : undefined} placeholder="Add details, e.g. which part is broken and what is needed…" className="resize-none bg-white text-sm" />
          {unableError && <p role="alert" className="text-xs font-medium text-rose-600">{unableError}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => { setUnableOpen(false); setUnableError(""); }}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={confirmUnable}>{unable ? "Save reason" : "Mark as unable to complete"}</Button>
          </div>
        </div>
      )}

      {(admin || serverSteps) && (
        <div className="border-b border-neutral-200">
          <button type="button" onClick={() => setStepsOpen((v) => !v)} aria-expanded={stepsOpen} className="flex w-full items-center gap-2 px-4 py-2.5 text-left transition hover:bg-neutral-50">
            <Wrench size={14} className="shrink-0 text-sky-700" />
            <span className="text-xs font-semibold text-neutral-800">Troubleshooting steps</span>
            {serverSteps ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">Recorded</span> : <span className="text-[11px] text-neutral-400">none yet</span>}
            <span className="ml-auto truncate text-[11px] text-neutral-500">{report.assisted_by ? <>Assisted by <b className="font-semibold text-neutral-700">{report.assisted_by}</b></> : admin ? "IT not specified" : ""}</span>
            <ChevronDown size={15} className={cn("shrink-0 text-neutral-400 transition", stepsOpen && "rotate-180")} />
          </button>
          {stepsOpen && (admin ? (
            <div className="space-y-2 px-4 pb-3">
              <Textarea ref={stepsRef} value={steps} onChange={(e) => { setSteps(e.target.value); if (stepsError) setStepsError(""); }} rows={3} maxLength={MAX_STEPS + 200} aria-label="Troubleshooting steps taken" aria-invalid={stepsError ? true : undefined}
                placeholder={"What did you do to fix it? e.g.\n1. Checked the printer cable\n2. Restarted the print spooler"} className="max-h-40 resize-y text-sm" />
              {stepsError && <p role="alert" className="text-xs font-medium text-rose-600">{stepsError}</p>}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  <span>Assisted by</span>
                  {canAssign
                    ? <AssistedBySelect staff={staff} id={report.assisted_by_id} name={report.assisted_by} onChange={(id) => onAssign?.(report.ticket_number, id)} className="h-8 w-48" />
                    : <b className="font-semibold text-neutral-700">{report.assisted_by || "you, once you reply or save"}</b>}
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn("text-[11px] tabular-nums", steps.length > MAX_STEPS ? "text-rose-600" : "text-neutral-400")}>{steps.length}/{MAX_STEPS}</span>
                  <Button variant="primary" size="sm" onClick={saveSteps} disabled={!stepsDirty || savingSteps}>{savingSteps ? "Saving…" : "Save steps"}</Button>
                </div>
              </div>
            </div>
          ) : <div className="px-4 pb-3"><p className="max-h-32 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-neutral-50 p-3 text-sm text-neutral-800">{serverSteps}</p></div>)}
        </div>
      )}

      {(admin || report.proofs?.length > 0) && (
        <div className="max-h-64 shrink-0 overflow-y-auto border-b border-neutral-200 px-4 py-2.5">
          <ProofGallery key={report.ticket_number} report={report} canEdit={admin} onChange={onReportChange} />
        </div>
      )}

      <div className="flex items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-2 text-xs text-neutral-500">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-neutral-900 text-[10px] font-semibold text-white">{chatPartner?.[0]?.toUpperCase() || "?"}</span>
        <span>You're chatting with <b className="font-semibold text-neutral-800">{chatPartner}</b></span>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 scrollbar-thin">
        {report.messages.map((m) => {
          const mine = admin ? ["it_admin", "it_super_admin"].includes(m.sender_role) : m.sender_role === "requester";
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-xl px-3.5 py-2.5 ${mine ? "bg-neutral-900 text-white" : "border border-neutral-200 bg-neutral-50 text-neutral-900"}`}>
                {!mine && <div className="mb-0.5 text-[11px] font-semibold">{m.sender_role === "requester" ? m.from : chatName(m.from)}</div>}
                <div className="whitespace-pre-wrap break-words text-sm">{m.text}</div>
                <div className={`mt-1 text-[10px] ${mine ? "text-neutral-300" : "text-neutral-500"}`}>{fmtMsg(m.created_at)}</div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {resolved ? (
        <div className="flex items-center justify-center gap-2 border-t border-neutral-200 bg-green-50 px-4 py-3.5 text-sm font-medium text-green-700">
          <CircleCheck size={16} /> Resolved{report.resolved_at ? ` on ${fmtDate(report.resolved_at)}` : ""}
        </div>
      ) : (
        <>
          {!admin && (
            <div className="border-t border-neutral-200 bg-neutral-50 px-3.5 py-3">
              <p className="mb-2 text-xs text-neutral-500">Once IT has taken care of this to your satisfaction, you can close it out yourself.</p>
              <Button variant="success" onClick={onResolve} className="h-8 w-full rounded-full text-xs font-semibold"><CircleCheck size={14} /> Mark as Resolved</Button>
            </div>
          )}
          <form onSubmit={send} noValidate className="border-t border-neutral-200 p-3">
            <div className="flex items-center gap-2">
              <Input {...form.bind("message")} aria-label="Message" maxLength={10000} autoComplete="off" placeholder="Write a message…" className="h-10 flex-1 rounded-lg" />
              <button type="submit" disabled={sending} aria-label="Send" className="grid h-10 w-10 place-items-center rounded-lg bg-neutral-900 text-white transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"><Send size={16} /></button>
            </div>
            {messageError && <p id="message-error" role="alert" className="mt-1.5 text-xs font-medium text-rose-600">{messageError}</p>}
          </form>
        </>
      )}

      <Dialog open={previewOpen && !!attachmentUrl} onOpenChange={setPreviewOpen}>
        <DialogContent className="flex max-h-[94vh] w-auto max-w-[96vw] flex-col gap-0 overflow-hidden p-0" aria-describedby="attachment-preview-desc">
          <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-2.5 pr-12">
            <DialogTitle className="text-sm">Attached screenshot</DialogTitle>
            <DialogDescription id="attachment-preview-desc" className="sr-only">Full-size preview of the screenshot attached to this request.</DialogDescription>
          </div>
          <div className="overflow-auto bg-neutral-100 p-2"><img src={attachmentUrl} alt="Full-size attached screenshot" className="mx-auto max-h-[82vh] max-w-full object-contain" /></div>
        </DialogContent>
      </Dialog>
    </Modal>
  );
}