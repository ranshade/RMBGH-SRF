import React, { useState } from "react";
import { FileText, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";

const titleOf = (d) => d.data.title?.trim() || "Untitled request";

export function SrmDraftsDialog({ drafts, onOpen, onDelete, onClose }) {
  const [removing, setRemoving] = useState(null);
  return <>
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent aria-describedby="drafts-desc" className="flex max-h-[85vh] max-w-lg flex-col gap-3">
        <DialogHeader><DialogTitle>Drafts</DialogTitle><DialogDescription id="drafts-desc">Unsubmitted requests saved in this browser.</DialogDescription></DialogHeader>
        {!drafts.length ? <EmptyState icon={FileText} title="No drafts" description="A form you close before submitting is saved here." />
          : <ul className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
            {drafts.map((d) => <li key={d.id} className="flex items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-slate-900">{titleOf(d)}</div>
                <div className="text-xs text-slate-500">Saved {new Date(d.savedAt).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" })}</div>
              </div>
              <Button size="sm" onClick={() => onOpen(d)}>Continue</Button>
              <Button size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50" aria-label={`Delete draft ${titleOf(d)}`} onClick={() => setRemoving(d)}><Trash2 size={15} /></Button>
            </li>)}
          </ul>}
      </DialogContent>
    </Dialog>
    {removing && <ConfirmDialog destructive title="Delete draft?" description={`"${titleOf(removing)}" will be permanently removed.`} confirmLabel="Delete" onConfirm={() => onDelete(removing.id)} onClose={() => setRemoving(null)} />}
  </>;
}
