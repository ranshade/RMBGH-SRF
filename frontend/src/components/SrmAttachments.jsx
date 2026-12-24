import React from "react";
import { Download, Paperclip, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

export const FILE_TYPES = ".pdf,.doc,.docx,.xls,.xlsx,.csv,.png,.jpg,.jpeg,.webp";
const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Upload box + list of files. files: [{ key, name, size, saved }] */
export function SrmAttachments({ files, canEdit, busy, onAdd, onRemove, onDownload }) {
  return <div className="col-span-full space-y-3">
    <div>
      <h3 className="text-sm font-medium text-slate-700">Upload your existing forms, reports, or screenshots</h3>
      <p className="text-xs text-slate-500">IT will use these as a reference. PDF, Word, Excel, CSV, or image; up to 5 MB each, 10 files. Hide patient and confidential information first.</p>
    </div>
    {canEdit && <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/50 px-4 py-6 text-sm text-slate-600 transition hover:border-brand/50 hover:bg-indigo-50/50 focus-within:ring-[3px] focus-within:ring-brand/25">
      <Upload size={20} className="text-brand" /> {busy ? "Uploading…" : "Choose files"}
      <input type="file" multiple accept={FILE_TYPES} disabled={busy} className="sr-only" onChange={(e) => { onAdd([...e.target.files]); e.target.value = ""; }} />
    </label>}
    {!files.length ? <p className="text-xs text-slate-500">No files attached.</p> : <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
      {files.map((f) => <li key={f.key} className="flex items-center gap-3 px-3 py-2 text-sm">
        <Paperclip size={15} className="shrink-0 text-slate-400" />
        <span className="min-w-0 flex-1 truncate" title={f.name}>{f.name}</span>
        <span className="text-xs text-slate-500">{size(f.size)}{f.saved ? "" : ", uploads on submit"}</span>
        {f.saved && <Button size="sm" variant="outline" aria-label={`Download ${f.name}`} onClick={() => onDownload(f)}><Download size={14} /></Button>}
        {canEdit && <Button size="sm" variant="ghost" className="text-rose-600" aria-label={`Remove ${f.name}`} disabled={busy} onClick={() => onRemove(f)}><Trash2 size={14} /></Button>}
      </li>)}
    </ul>}
  </div>;
}
