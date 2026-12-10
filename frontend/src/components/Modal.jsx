import React from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

/** Backwards-compatible wrapper: every old <Modal> is now a Radix/shadcn Dialog. */
export function Modal({ onClose, className, title = "Dialog", children }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent showClose={false} aria-describedby={undefined} className={className}>
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
