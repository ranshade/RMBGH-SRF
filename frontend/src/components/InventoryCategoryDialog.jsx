import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** onSave(name) must throw on failure; the message is shown here. */
export function InventoryCategoryDialog({ onClose, onSave }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    if (name.trim().length < 2) { setError("Type at least 2 characters."); return; }
    setBusy(true); setError("");
    try { await onSave(name.trim()); onClose(); }
    catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="category-desc" className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Add category</DialogTitle>
          <DialogDescription id="category-desc">It appears on the Inventory page and as its own Excel tab.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="mt-4 space-y-3">
          <Input autoFocus aria-label="Category name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. ROUTER" />
          {error && <p role="alert" className="text-xs font-medium text-rose-600">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Add category"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
