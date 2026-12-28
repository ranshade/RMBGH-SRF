import { RowActions } from "@/components/RowActions";
import { Table } from "@/components/ui/table";
import React, { useCallback, useEffect, useState } from "react";
import { Eye, ClipboardCheck, MessageSquareText, Check, ChevronLeft, ChevronRight, CircleCheck, Clock3, FileText, FilePen, Plus, Printer, Send, Trash2, Undo2 } from "lucide-react";
import { api, apiBlob } from "@/lib/api";
import { SECTIONS, IT_SECTION } from "@/lib/srmForm";
import { printSrm } from "@/lib/srmPrint";
import { cn } from "@/lib/utils";
import { SrmAttachments, FILE_TYPES } from "@/components/SrmAttachments";
import { Field, STATUSES, STATUS_STYLE, filled } from "@/components/SrmFields";
import { SrmRemarksDialog, sectionRemarks } from "@/components/SrmRemarksDialog";
import { SrmReview } from "@/components/SrmReview";
import { hasAnswers, loadDrafts, newDraftId, removeDraft, saveDraft } from "@/lib/srmDrafts";
import { SrmDraftsDialog } from "@/components/SrmDraftsDialog";
import { FilterBar } from "@/components/FilterBar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { PageHeader } from "@/components/PageHeader";
import { SectionCard } from "@/components/SectionCard";
import { StatCard, StatGrid } from "@/components/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { FormField } from "@/components/FormField";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const missingIn = (x, data) => x.fields.filter((f) => f.required && (f.type === "checks" ? (data[f.k]?.length || 0) < f.options.length : !filled(data[f.k])));

function BrdForm({ record, draft, user, reviewer, notify, onClose }) {
  const [draftId] = useState(() => draft?.id || newDraftId());
  const [data, setData] = useState(() => {
    if (record) return record.data;
    const fresh = { version: "1.0", date: new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" }), prepared_by: user.name, sign_prepared: user.name };
    return { ...fresh, ...draft?.data, prepared_by: user.name, sign_prepared: user.name };
  });
  const it = record?.it || {};
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [people, setPeople] = useState([]);
  useEffect(() => { api("/system-requests/people").then((r) => setPeople(r.data)).catch(() => {}); }, []); // suggestions lang; puwede pa ring i-type
  const [files, setFiles] = useState(() => (record?.files || []).map((f) => ({ ...f, key: f.id, saved: true })));
  const [uploading, setUploading] = useState(false);
  const [tried, setTried] = useState(false);
  const canAttach = !record || (record.mine && ["Submitted", "Returned"].includes(record.status));
  // Remarks are shown to the requester only once IT has responded, not while it is still reviewing.
  const responded = !!record?.mine && ["Returned", "Approved", "Deferred", "Not recommended"].includes(record.status);
  const [showRemarks, setShowRemarks] = useState(responded);
  const remarks = responded ? sectionRemarks(record.it) : [];
  const editable = !record || (record.status === "Returned" && record.mine);
  const showIt = record && (reviewer || filled(Object.values(record.it || {})));
  const sections = showIt ? [...SECTIONS.slice(0, -1), IT_SECTION, SECTIONS.at(-1)] : SECTIONS;
  const s = sections[step];
  const isIt = s.id === "15";
  const done = (x) => (x.id === "16" ? !missingIn(x, data).length : (x.id === "13" && files.length > 0) || (!missingIn(x, data).length && x.fields.some((f) => !["version", "date", "prepared_by", "sign_prepared"].includes(f.k) && filled(data[f.k]))));
  const count = SECTIONS.filter(done).length;

  useEffect(() => { if (!record && data !== draft?.data) saveDraft(user.id, draftId, data); }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const upload = (id, file) => { const body = new FormData(); body.append("file", file); return api(`/system-requests/${id}/files`, { method: "POST", body }); };

  async function addFiles(picked) {
    const ok = picked.filter((f) => f.size <= 5 * 1048576 && FILE_TYPES.split(",").includes(`.${f.name.split(".").pop().toLowerCase()}`)).slice(0, 10 - files.length);
    if (ok.length < picked.length) notify("Some files were skipped. Check the file type, the 5 MB size, and the 10 file limit.", "error");
    if (!record) return setFiles((old) => [...old, ...ok.map((file) => ({ key: `${file.name}-${file.size}-${Math.random()}`, name: file.name, size: file.size, file }))]);
    setUploading(true);
    try {
      for (const file of ok) { const { data: f } = await upload(record.id, file); setFiles((old) => [...old, { ...f, key: f.id, saved: true }]); }
    } catch (e) { notify(e.message, "error"); }
    finally { setUploading(false); }
  }
  async function removeFile(f) {
    if (f.saved) {
      if (!window.confirm(`Remove ${f.name}?`)) return;
      try { await api(`/system-requests/${record.id}/files/${f.id}`, { method: "DELETE" }); } catch (e) { return notify(e.message, "error"); }
    }
    setFiles((old) => old.filter((x) => x.key !== f.key));
  }
  async function download(f) {
    try {
      const url = URL.createObjectURL(await apiBlob(`/system-requests/${record.id}/files/${f.id}`));
      Object.assign(document.createElement("a"), { href: url, download: f.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { notify(e.message, "error"); }
  }

  async function send(path, method, body, message) {
    setBusy(true);
    try {
      const res = await api(path, { method, body: JSON.stringify(body) });
      if (!record) removeDraft(user.id, draftId);
      const failed = [];
      for (const f of files.filter((x) => !x.saved)) { try { await upload(res.data.id, f.file); } catch { failed.push(f.name); } }
      if (failed.length) notify(`Request saved, but these files did not upload: ${failed.join(", ")}. Open the request to add them again.`, "error");
      else notify(message);
      onClose();
    } catch (e) { notify(e.message, "error"); }
    finally { setBusy(false); }
  }
  const bodyRef = React.useRef(null);
  const go = (i) => { setStep(i); bodyRef.current?.scrollTo({ top: 0 }); };
  const close = () => { if (files.some((f) => !f.saved) && !window.confirm(record ? "Close the form? The chosen files will not be kept." : "Close the form? Your answers are saved as a draft, but the chosen files are not.")) return; if (!record && hasAnswers(data)) notify("Saved to Drafts."); onClose(); };
  function submit() {
    setTried(true);
    const bad = sections.findIndex((x) => x.id !== "15" && missingIn(x, data).length);
    if (bad >= 0) { go(bad); return notify(`Please complete: ${missingIn(sections[bad], data).map((f) => f.label).join(", ")}`, "error"); }
    return send(record ? `/system-requests/${record.id}` : "/system-requests", record ? "PUT" : "POST", { data }, "System request submitted.");
  }

  const percent = Math.round((count / SECTIONS.length) * 100);
  const remark = remarks.find((x) => x.id === s.id)?.remark;
  const heading = (x) => (x.id === "details" ? x.title : `${x.id}. ${x.title}`);

  return <Dialog open onOpenChange={(v) => { if (!v) close(); }}>
    <DialogContent className={cn(SCROLL_DIALOG, "h-[92vh] w-[98vw] max-w-[100rem]")} onInteractOutside={(e) => e.preventDefault()}>
      <DialogHeader className={HEADER_BAR}>
        <div className="flex flex-wrap items-center gap-3">
          <TitleTile icon={FileText} />
          <div className="min-w-0 flex-1">
            <DialogTitle>{record ? record.title : "New System Request"}</DialogTitle>
            <DialogDescription>Business Requirements Document (BRD){record ? `, ${record.reference}` : ""}</DialogDescription>
          </div>
          {record && <Badge className={STATUS_STYLE[record.status]}>{record.status}</Badge>}
          {responded && <Button size="sm" variant="outline" onClick={() => setShowRemarks(true)}><MessageSquareText size={15} /> IT remarks</Button>}
          <Button size="sm" variant="outline" onClick={() => printSrm(record ? { ...record, data, it, files } : { data, files, department: user.department })}><Printer size={15} /> Print</Button>
        </div>
      </DialogHeader>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <aside className="flex max-h-44 shrink-0 flex-col border-b border-slate-100 bg-slate-50/60 lg:max-h-none lg:w-64 lg:border-b-0 lg:border-r">
          <div className="px-4 pt-3 text-xs font-semibold text-slate-600">
            <div className="flex justify-between"><span>{count} of {SECTIONS.length} answered</span><span className="text-brand">{percent}%</span></div>
            <div className="mt-2 h-1.5 rounded-full bg-slate-200"><div className="h-full rounded-full bg-brand transition-all" style={{ width: `${percent}%` }} /></div>
          </div>
        <ol className="scrollbar-thin min-h-0 flex-1 space-y-0.5 overflow-y-auto p-2">
          {sections.map((x, i) => <li key={x.id}><Button variant="ghost" aria-current={i === step ? "step" : undefined} onClick={() => go(i)} className={cn("h-auto w-full justify-start gap-3 whitespace-normal px-2.5 py-2 text-left font-normal", i === step && "bg-sky-50 font-semibold text-brand hover:bg-sky-50")}>
            <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[11px]", done(x) ? "border-brand bg-brand text-white" : i === step ? "border-brand text-brand" : "border-slate-200 text-slate-500")}>{done(x) ? <Check size={13} /> : x.id === "details" ? "•" : x.id}</span>{x.title}{x.fields.some((f) => f.required) && <span className="-ml-2 text-rose-500" title="Has required questions">*</span>}{remarks.some((r) => r.id === x.id) && <MessageSquareText size={14} className="ml-auto shrink-0 text-amber-600" aria-label="Has IT remarks" />}
          </Button></li>)}
        </ol>
        </aside>
        <div ref={bodyRef} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div><h2 className="text-base font-semibold text-slate-900">{heading(s)}</h2>{s.intro && <p className="text-sm text-slate-500">{s.intro}</p>}</div>
            <span className="text-xs tabular-nums text-slate-500">Step {step + 1} of {sections.length}</span>
          </div>
        {remark && <div className="mb-4 whitespace-pre-wrap rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"><b>IT remarks:</b> {remark}</div>}
        {editable && <p className="mb-4 text-xs text-slate-500"><span className="text-rose-500">*</span> Required</p>}
        <div className="grid gap-5 md:grid-cols-2">
          {s.id === "13" && <SrmAttachments files={files} canEdit={canAttach} busy={uploading || busy} onAdd={addFiles} onRemove={removeFile} onDownload={download} />}
          {s.fields.map((f) => <Field key={`${s.id}-${f.k}`} f={f} suggestions={people} name={`${s.id}-${f.k}`} error={tried && editable && missingIn(s, data).includes(f) ? "This is required." : undefined} disabled={isIt || !editable} value={(isIt ? it : data)[f.k]} onChange={(v) => setData((old) => ({ ...old, [f.k]: v }))} />)}
        </div>
        </div>
      </div>

      <DialogFooter className={cn(FOOTER_BAR, "flex-row justify-between sm:justify-between")}>
        <Button size="sm" variant="outline" disabled={step === 0} onClick={() => go(step - 1)}><ChevronLeft size={16} /> Previous</Button>
        {step < sections.length - 1 ? <Button size="sm" onClick={() => go(step + 1)}>Next <ChevronRight size={16} /></Button> : editable && <Button size="sm" disabled={busy} onClick={submit}><Send size={15} /> {busy ? "Submitting…" : "Submit request"}</Button>}
      </DialogFooter>
      {responded && <SrmRemarksDialog record={record} open={showRemarks} onOpenChange={setShowRemarks} onGo={(id) => { setShowRemarks(false); go(sections.findIndex((x) => x.id === id)); }} />}
    </DialogContent>
  </Dialog>;
}

export function SystemRequests({ user, reviewer, canReview, notify }) {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(undefined); // undefined = list, null = new form, object = existing
  const load = useCallback(() => api("/system-requests").then((r) => setList(r.data)).catch((e) => { setList([]); notify(e.message, "error"); }), [notify]);
  useEffect(() => { load(); }, [load]);
  const [tab, setTab] = useState("All");
  const [search, setSearch] = useState("");
  const [dept, setDept] = useState("All");
  const [draft, setDraft] = useState(null); // draft na itinutuloy; null = blank form
  const [drafts, setDrafts] = useState(() => loadDrafts(user.id));
  const [showDrafts, setShowDrafts] = useState(false);
  const newForm = (d = null) => { setDraft(d); setShowDrafts(false); setOpen(null); };
  const close = () => { setOpen(undefined); setDraft(null); setDrafts(loadDrafts(user.id)); load(); };
  // Reviewers get a different screen; a requester's own returned request still opens as the editable form.
  if (reviewer && open && !open.asOwner) return <SrmReview record={open} canReview={canReview} notify={notify} onClose={close} />;
  const count = (...st) => (list || []).filter((x) => st.includes(x.status)).length;
  const q = search.trim().toLowerCase();
  const rows = (list || []).filter((x) => (tab === "All" || x.status === tab) && (dept === "All" || x.department === dept) && (!q || [x.reference, x.title, x.department].some((v) => (v || "").toLowerCase().includes(q))));
  return <div className="page-shell">
    <PageHeader icon={FileText} title="System Requests" description={reviewer ? "Review the system requests of departments." : "Ask IT for a new system, feature, or change for your department."}
      action={<div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => printSrm()}><Printer size={16} /> Print blank form</Button><Button size="sm" variant="outline" onClick={() => setShowDrafts(true)}><FilePen size={16} /> Drafts{drafts.length > 0 && ` (${drafts.length})`}</Button><Button size="sm" onClick={() => newForm()}><Plus size={16} /> New system request</Button></div>} />
    <StatGrid cols={3} className="mt-5">
      <StatCard label="Waiting for review" value={count("Submitted", "Under review")} icon={Clock3} tone="amber" />
      <StatCard label="Returned" value={count("Returned")} icon={Undo2} tone="sky" />
      <StatCard label="Approved" value={count("Approved")} icon={CircleCheck} tone="emerald" />
    </StatGrid>
    <SectionCard flush className="mt-5" title={reviewer ? "Review queue" : "My requests"}>
      <FilterBar search={search} onSearch={setSearch} placeholder="Search number, title, department…" filters={[
        { label: "Filter by status", value: tab, onChange: setTab, options: [{ value: "All", label: "All statuses" }, ...STATUSES.map((x) => ({ value: x, label: x }))] },
        ...(reviewer ? [{ label: "Filter by department", value: dept, onChange: setDept, options: [{ value: "All", label: "All departments" }, ...[...new Set((list || []).map((x) => x.department))].sort().map((x) => ({ value: x, label: x }))] }] : []),
      ]} />
      {!rows.length ? <EmptyState icon={FileText} title={!list ? "Loading…" : list.length ? "No matching requests" : "No system requests yet"} description={list && !list.length ? "Click New system request to fill up the form." : undefined} />
        : <div className="overflow-x-auto"><Table className="w-full min-w-[760px] text-left text-sm">
          <thead><tr className="text-[11px] uppercase tracking-wider text-slate-500">{["Reference", "Title", "Department", "Urgency", "Status", ""].map((h) => <th key={h} className="border-b border-neutral-200 bg-slate-50/80 px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{rows.map((x) => <tr key={x.id} className="border-b border-neutral-100 last:border-b-0">
            <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-600">{x.reference}</td><td className="px-4 py-3 font-semibold text-slate-900">{x.title}</td><td className="px-4 py-3 text-slate-600">{x.department}</td>
            <td className="px-4 py-3"><Badge>{x.data.urgency}</Badge></td><td className="px-4 py-3"><Badge className={STATUS_STYLE[x.status]}>{x.status}</Badge></td>
            <td className="px-4 py-3"><div className="flex justify-end"><RowActions label={`Actions for ${x.reference}`} items={[{ label: x.mine || !reviewer ? "Open" : "Review", icon: Eye, onSelect: () => setOpen(x.mine ? { ...x, asOwner: true } : x) }, { label: "Review", icon: ClipboardCheck, hidden: !(reviewer && x.mine), onSelect: () => setOpen(x) }, { label: "Print", icon: Printer, onSelect: () => printSrm(x) }]} /></div></td>
          </tr>)}</tbody>
        </Table></div>}
    </SectionCard>
    {showDrafts && <SrmDraftsDialog drafts={drafts} onOpen={newForm} onDelete={(id) => { removeDraft(user.id, id); setDrafts(loadDrafts(user.id)); }} onClose={() => setShowDrafts(false)} />}
    {open !== undefined && <BrdForm record={open} draft={draft} user={user} reviewer={reviewer} notify={notify} onClose={close} />}
  </div>;
}
