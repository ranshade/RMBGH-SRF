import React from "react";
import { ChevronRight, MessageSquareText } from "lucide-react";
import { SECTIONS } from "@/lib/srmForm";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DialogBody, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { STATUS_STYLE } from "@/components/SrmFields";
import { cn } from "@/lib/utils";

/** Sections IT left a remark on, in form order. */
export const sectionRemarks = (it) => SECTIONS.filter((s) => String(it?.section_remarks?.[s.id] || "").trim()).map((s) => ({ ...s, remark: it.section_remarks[s.id] }));

export function SrmRemarksDialog({ record, open, onOpenChange, onGo }) {
  const items = sectionRemarks(record.it);
  const returned = record.status === "Returned";
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className={cn(SCROLL_DIALOG, "max-w-xl")}>
      <DialogHeader className={HEADER_BAR}>
        <div className="flex items-center gap-3"><TitleTile icon={MessageSquareText} /><div>
          <DialogTitle>{returned ? "Your request needs revision" : "Response from IT"}</DialogTitle>
          <DialogDescription>{record.reference} <Badge className={STATUS_STYLE[record.status]}>{record.status}</Badge></DialogDescription>
        </div></div>
      </DialogHeader>
      <DialogBody className="space-y-4">
        {record.it?.remarks && <div className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-sm text-slate-800">{record.it.remarks}</div>}
        {items.length > 0 && <>
          <p className="text-xs text-slate-500">Click a number to go to that section.</p>
          <ul className="space-y-2">{items.map((s) => <li key={s.id}>
            <Button variant="outline" className="h-auto w-full justify-start gap-3 whitespace-normal p-3 text-left font-normal" onClick={() => onGo(s.id)}>
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-xs font-semibold text-white">{s.id === "details" ? "•" : s.id}</span>
              <span className="min-w-0 flex-1"><span className="block font-semibold">{s.title}</span><span className="block whitespace-pre-wrap break-words text-slate-600">{s.remark}</span></span>
              <ChevronRight size={16} className="shrink-0 text-slate-400" />
            </Button>
          </li>)}</ul>
        </>}
        {!items.length && !record.it?.remarks && <p className="text-sm text-slate-500">No remarks were added.</p>}
      </DialogBody>
      <DialogFooter className={FOOTER_BAR}><Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
