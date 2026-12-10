import React from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/FormField";
import { useSubmit } from "@/lib/useSubmit";

/** Reusable confirmation dialog. onConfirm may be async; errors are shown inside the dialog. */
export function ConfirmDialog({ title, description, confirmLabel = "Confirm", busyLabel = "Working…", destructive = false, onConfirm, onClose }) {
  const { busy, serverError, run } = useSubmit(onClose);
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="confirm-desc">
        <div className="space-y-4">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription id="confirm-desc">{description}</DialogDescription>
          </DialogHeader>
          <FormAlert>{serverError}</FormAlert>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button variant={destructive ? "destructive" : "default"} disabled={busy} onClick={() => run(onConfirm)}>{busy ? busyLabel : confirmLabel}</Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
