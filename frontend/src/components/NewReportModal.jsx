import React, { useRef, useState } from "react";
import { Camera, Paperclip, Send, X } from "lucide-react";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, CATEGORY_GROUPS, SEVERITIES, TEAMS, fmtNow } from "@/lib/format";
import { maxLength, minLength, oneOf, required, useForm } from "@/lib/validation";
import { prepareImage } from "@/lib/image";

const MAX_FILE_MB = 5;
const FILE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

/** Step 1: which team should receive the request. */
function TeamPicker({ onPick, onClose }) {
  const [choice, setChoice] = useState("");
  const [error, setError] = useState("");
  const next = (e) => { e.preventDefault(); if (!choice) { setError("Please choose which team should receive this request."); return; } onPick(choice); };
  return (
    <Modal onClose={onClose} title="Send request to" className="max-w-md">
      <form onSubmit={next} noValidate className="relative p-6 pb-5">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-5 top-5 rounded-md p-1 text-neutral-700 hover:bg-neutral-100"><X size={16} /></button>
        <h2 className="text-lg font-semibold tracking-tight">Who should receive this request?</h2>
        <p className="mt-0.5 text-sm text-neutral-500">Choose the team that can help you.</p>
        <div className="mt-5">
          <FormField id="team" label="Send to" required error={error}>
            <Select value={choice} onValueChange={(v) => { setChoice(v); setError(""); }}>
              <SelectTrigger id="team"><SelectValue placeholder="Select a team" /></SelectTrigger>
              <SelectContent>{Object.entries(TEAMS).map(([key, t]) => <SelectItem key={key} value={key}>{t.label}</SelectItem>)}</SelectContent>
            </Select>
          </FormField>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Button type="button" variant="outline" onClick={onClose} className="h-11">Cancel</Button>
          <Button type="submit" className="h-11">Continue</Button>
        </div>
      </form>
    </Modal>
  );
}

export function NewReportModal({ user, onClose, onSubmit }) {
  const [team, setTeam] = useState(null);
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now] = useState(fmtNow);
  const fileRef = useRef(null);
  const cameraRef = useRef(null);

  const form = useForm({ description: "", severity: "Medium", category: "", equipment_name: "" }, () => ({
    equipment_name: team === "biomed" ? [required("Equipment"), maxLength("Equipment", 120)] : [],
    category: team === "it" ? [oneOf("category", CATEGORIES)] : [],
    description: [required("Description"), minLength("Description", 10), maxLength("Description", 10000)],
    severity: [oneOf("priority", SEVERITIES.map((s) => s.value))],
  }));

  // Photos from a phone camera are large, so they are shrunk before the size check.
  async function pickFile(e) {
    const input = e.target, original = input.files?.[0] || null;
    setFileError("");
    if (!original) { setFile(null); return; }
    const picked = await prepareImage(original);
    if (!FILE_TYPES.includes(picked.type)) { setFileError("Only PNG, JPG, WEBP, or GIF images are allowed."); setFile(null); input.value = ""; return; }
    if (picked.size > MAX_FILE_MB * 1024 * 1024) { setFileError(`The photo must be ${MAX_FILE_MB} MB or smaller.`); setFile(null); input.value = ""; return; }
    setFile(picked);
  }
  function clearFile() { setFile(null); setFileError(""); if (fileRef.current) fileRef.current.value = ""; if (cameraRef.current) cameraRef.current.value = ""; }

  const submit = form.handleSubmit(async (values) => {
    if (fileError) return;
    setBusy(true);
    const fd = new FormData();
    fd.append("description", values.description.trim());
    fd.append("severity", values.severity);
    fd.append("team", team);
    if (team === "it") fd.append("category", values.category);
    if (team === "biomed") fd.append("equipment_name", values.equipment_name.trim());
    if (file) fd.append("screenshot", file);
    const ok = await onSubmit(fd);
    if (!ok) setBusy(false);
  });

  const readonly = "mt-1.5 flex h-10 items-center rounded-md border border-neutral-200 bg-neutral-50 px-3 text-sm text-neutral-800";
  const length = form.values.description.length;

  if (!team) return <TeamPicker onPick={setTeam} onClose={onClose} />;

  return (
    <Modal onClose={onClose} title="New Service Request" className="max-w-3xl">
      <form onSubmit={submit} noValidate className="relative p-6 pb-5">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-5 top-5 rounded-md p-1 text-neutral-700 hover:bg-neutral-100"><X size={16} /></button>
        <h2 className="text-lg font-semibold tracking-tight">New Service Request</h2>
        <p className="mt-0.5 text-sm text-neutral-500">Fill in the details below. Fields marked <span className="text-rose-500">*</span> are required.</p>
        <div className="mt-2.5 flex items-center gap-2 text-sm"><span className="text-neutral-500">Sending to</span><span className="rounded-full border border-brand/20 bg-brand/10 px-2.5 py-0.5 text-xs font-semibold text-brand">{TEAMS[team].label}</span><button type="button" onClick={() => setTeam(null)} className="text-xs font-medium text-neutral-500 underline-offset-2 hover:text-brand hover:underline">Change</button></div>

        <div className="mt-6 space-y-3">
          <div><div className="text-xs text-neutral-600">Name</div><div className={readonly}>{user.name}</div></div>
          <div className="grid gap-3 sm:grid-cols-2">
          <div><div className="text-xs text-neutral-600">Date &amp; Time</div><div className={readonly}>{now}</div></div>
          <div><div className="text-xs text-neutral-600">Department</div><div className={readonly}>{user.department || "—"}</div></div>
          </div>
        </div>

        {team === "biomed" && (
          <FormField className="mt-5" id="equipment_name" label="Equipment / device" required error={form.shown("equipment_name")}>
            <Input {...form.bind("equipment_name")} maxLength={120} placeholder="e.g. Drop light, Patient monitor, Infusion pump" />
          </FormField>
        )}
        {team === "it" && (
          <FormField className="mt-5" id="category" label="Category" required error={form.shown("category")}>
            <Select {...form.bindSelect("category")}>
              <SelectTrigger {...form.triggerProps("category")}><SelectValue placeholder="Select a category" /></SelectTrigger>
              <SelectContent>{CATEGORY_GROUPS.map(([heading, items]) => <SelectGroup key={heading}>
                <SelectLabel>{heading}</SelectLabel>
                {items.map((c) => <SelectItem key={c} value={c}>{c.startsWith("Others (") ? "Others (file transfer, backup, etc.)" : c}</SelectItem>)}
              </SelectGroup>)}</SelectContent>
            </Select>
          </FormField>
        )}
        <FormField className="mt-5" id="description" label="What do you need help with?" required error={form.shown("description")} hint={`At least 10 characters. ${length}/10000`}>
          <Textarea {...form.bind("description")} autoFocus rows={3} maxLength={10000} className="resize-none" placeholder={`Describe the problem or what you need from ${TEAMS[team].short}…`} />
        </FormField>

        <div className="mt-5">
          <div className="text-sm font-medium text-slate-700">Screenshot <span className="font-normal text-slate-400">(optional)</span></div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={pickFile} />
          <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={pickFile} />
          <div className="mt-1.5 flex items-center gap-2">
            <Button variant="outline" onClick={() => fileRef.current?.click()} className="h-9 px-3.5 shadow-sm"><Paperclip size={15} /> {file ? "Change Screenshot" : "Attach Screenshot"}</Button>
            <Button variant="outline" onClick={() => cameraRef.current?.click()} className="h-9 px-3.5 shadow-sm"><Camera size={15} /> Take Photo</Button>
            {file && (
              <span className="flex min-w-0 items-center gap-1.5 text-xs text-neutral-600">
                <span className="truncate">{file.name}</span>
                <button type="button" aria-label="Remove screenshot" onClick={clearFile} className="rounded p-0.5 hover:bg-neutral-100"><X size={13} /></button>
              </span>
            )}
          </div>
          {fileError ? <p role="alert" className="mt-1.5 text-xs font-medium text-rose-600">{fileError}</p> : <p className="mt-1.5 text-xs text-slate-500">PNG, JPG, WEBP, or GIF · up to {MAX_FILE_MB} MB. On a phone, Take Photo opens the camera.</p>}
        </div>

        <FormField className="mt-5" id="severity" label="Priority" required error={form.shown("severity")}>
          <Select {...form.bindSelect("severity")}>
            <SelectTrigger {...form.triggerProps("severity")}><SelectValue placeholder="Select priority" /></SelectTrigger>
            <SelectContent>{SEVERITIES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
          </Select>
        </FormField>

        <div className="mt-6 grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={onClose} className="h-11">Cancel</Button>
          <Button type="submit" disabled={busy} className="h-11"><Send size={15} /> {busy ? "Submitting…" : "Submit Request"}</Button>
        </div>
      </form>
    </Modal>
  );
}