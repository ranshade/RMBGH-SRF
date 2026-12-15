import React, { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormAlert } from "@/components/FormField";
import { DialogBody, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG } from "@/components/DialogParts";
import { useSubmit } from "@/lib/useSubmit";
import { cn } from "@/lib/utils";

/** Bulk delete: removes every unit of one department. The department name must be typed to confirm. onConfirm() must throw on failure. */
export function InventoryDeleteDepartmentDialog({ department, items, onClose, onConfirm }) {
  const { busy, serverError, run } = useSubmit(onClose);
  const [typed, setTyped] = useState("");
  const matches = typed.trim().toLowerCase() === department.toLowerCase();
  const units = items.reduce((n, a) => n + a.quantity, 0);
  const preview = items.slice(0, 6);

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="delete-dept-desc" className={cn(SCROLL_DIALOG, "max-w-lg")}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-600 ring-1 ring-rose-100"><TriangleAlert size={20} /></span>
            <div className="min-w-0">
              <DialogTitle className="leading-tight">Delete department</DialogTitle>
              <DialogDescription id="delete-dept-desc" className="mt-1">This permanently removes every unit in <b className="font-semibold text-slate-700">{department}</b>.</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-4">
          <div className="rounded-xl border border-rose-200 bg-rose-50/60 px-4 py-3">
            <div className="text-sm font-semibold text-rose-800">{items.length} record{items.length === 1 ? "" : "s"} ({units} unit{units === 1 ? "" : "s"}) will be deleted</div>
            <ul className="mt-2 space-y-0.5 text-xs text-rose-900">
              {preview.map((a) => <li key={a.id} className="truncate">• {[a.brand || a.name, a.brand_model, a.serial_no && `S/N ${a.serial_no}`].filter(Boolean).join(" · ")}{a.assigned_to ? ` — ${a.assigned_to}` : ""}</li>)}
              {items.length > preview.length && <li className="text-rose-700">…and {items.length - preview.length} more</li>}
            </ul>
          </div>
          <p className="text-xs text-slate-500">This cannot be undone. Tip: export the inventory to Excel first if you may need these records again.</p>
          <div className="space-y-1.5">
            <label htmlFor="confirm-dept" className="text-sm font-medium text-slate-700">Type <span className="font-semibold text-slate-900">{department}</span> to confirm</label>
            <Input id="confirm-dept" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoFocus placeholder={department} />
          </div>
          <FormAlert>{serverError}</FormAlert>
        </DialogBody>

        <DialogFooter className={FOOTER_BAR}>
          <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button onClick={() => run(onConfirm)} disabled={busy || !matches} className="bg-rose-600 text-white hover:bg-rose-700 disabled:bg-rose-300">{busy ? "Deleting…" : `Delete ${items.length} record${items.length === 1 ? "" : "s"}`}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
