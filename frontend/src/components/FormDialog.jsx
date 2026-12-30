import React from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DialogBody, FOOTER_BAR, FORM_COLUMN, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { cn } from "@/lib/utils";

/**
 * Reusable shadcn dialog with a form: fixed header, scrolling body, fixed Cancel / Submit footer.
 * Leave submitLabel out for a view-only dialog. It cannot be closed while busy.
 */
export function FormDialog({ icon, title, description, size = "max-w-lg", busy = false, submitLabel, busyLabel = "Saving…", cancelLabel = "Cancel", onSubmit, onClose, children }) {
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className={cn(SCROLL_DIALOG, size)}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3">{icon && <TitleTile icon={icon} />}
            <div className="min-w-0"><DialogTitle className="leading-tight">{title}</DialogTitle><DialogDescription className="mt-1">{description}</DialogDescription></div></div>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className={FORM_COLUMN}>
          <DialogBody>{children}</DialogBody>
          <DialogFooter className={cn(FOOTER_BAR, "sm:justify-end")}>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>{cancelLabel}</Button>
            {submitLabel && <Button type="submit" disabled={busy}>{busy ? busyLabel : submitLabel}</Button>}
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
