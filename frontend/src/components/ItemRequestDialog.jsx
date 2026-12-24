import React, { useState } from "react";
import { Building2, Info, PackagePlus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FilterSelect } from "@/components/FilterSelect";
import { DialogBody, FOOTER_BAR, HEADER_BAR, SCROLL_DIALOG, TitleTile } from "@/components/DialogParts";
import { PRIORITIES } from "@/lib/itemRequests";
import { cn } from "@/lib/utils";

const label = "block space-y-1.5 text-sm font-medium text-slate-700";

/** The form for asking for a new item. options = { categories, department, on_hand: { category: count } } from the server. onSave(payload) must throw on failure. */
export function ItemRequestDialog({ options, onClose, onSave }) {
  const [v, setV] = useState({ category: "", item_name: "", quantity: "1", priority: "Normal", specification: "", reason: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setV((c) => ({ ...c, [k]: e.target.value }));
  const have = v.category && v.category !== "Other" ? Object.entries(options.on_hand || {}).find(([k]) => k.toLowerCase() === v.category.toLowerCase())?.[1] ?? 0 : null;

  function pickCategory(category) { setV((c) => ({ ...c, category, item_name: c.item_name || (category === "Other" ? "" : category) })); }
  async function submit(e) {
    e.preventDefault();
    const qty = Number(v.quantity);
    if (!v.category) { setError("Choose the type of item."); return; }
    if (v.item_name.trim().length < 2) { setError("Enter what you need."); return; }
    if (!Number.isInteger(qty) || qty < 1 || qty > 500) { setError("Enter how many you need (1 to 500)."); return; }
    if (v.reason.trim().length < 10) { setError("Explain why the department needs it (at least 10 characters)."); return; }
    setBusy(true); setError("");
    try { await onSave({ category: v.category, item_name: v.item_name.trim(), quantity: qty, priority: v.priority, specification: v.specification.trim() || null, reason: v.reason.trim() }); onClose(); }
    catch (err) { setError(err.message); setBusy(false); }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="ir-desc" className={cn(SCROLL_DIALOG, "max-w-xl")}>
        <DialogHeader className={HEADER_BAR}>
          <div className="flex items-center gap-3"><TitleTile icon={PackagePlus} />
            <div className="min-w-0"><DialogTitle className="leading-tight">Request new items</DialogTitle>
              <DialogDescription id="ir-desc" className="mt-1">For example, when your department does not have enough PCs. The IT Department reviews it and plans the purchase.</DialogDescription></div></div>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogBody>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm"><Building2 size={15} className="text-slate-400" /><span className="text-slate-500">Department</span><b className="font-semibold text-slate-900">{options.department || "Not set"}</b></div>
            {!options.department && <Alert variant="warning"><Info /><AlertDescription>Your account has no department yet. Ask the IT Department to set it before you send a request.</AlertDescription></Alert>}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className={label}>Type of item<FilterSelect value={v.category} onValueChange={pickCategory} aria-label="Type of item" placeholder="Choose a type" className="h-10" options={[...options.categories, "Other"].map((c) => ({ value: c, label: c }))} /></div>
              <div className={label}>Priority<FilterSelect value={v.priority} onValueChange={(x) => setV((c) => ({ ...c, priority: x }))} aria-label="Priority" className="h-10" options={PRIORITIES.map((p) => ({ value: p, label: p }))} /></div>
              {have !== null && <div className="sm:col-span-2"><Alert><Info /><AlertDescription>{options.department || "Your department"} currently has <b className="font-semibold">{have}</b> {v.category} in the inventory{have === 0 ? " (none yet)" : ""}. IT will see this number with your request.</AlertDescription></Alert></div>}
              <label className={cn(label, "sm:col-span-2")}>What do you need?<Input value={v.item_name} onChange={set("item_name")} maxLength={160} placeholder="e.g. Desktop computer" /></label>
              <label className={label}>How many?<Input type="number" inputMode="numeric" min={1} max={500} value={v.quantity} onChange={set("quantity")} /></label>
              <label className={cn(label, "sm:col-span-2")}>Specification <span className="font-normal text-slate-400">(optional)</span><Textarea value={v.specification} onChange={set("specification")} rows={2} maxLength={1000} className="resize-none" placeholder="Anything specific, e.g. 8 GB RAM, with monitor" /></label>
              <label className={cn(label, "sm:col-span-2")}>Why is it needed?<Textarea value={v.reason} onChange={set("reason")} rows={3} maxLength={1000} className="resize-none" placeholder="e.g. We have 3 PCs for 8 staff, so they take turns encoding." /></label>
            </div>
            {error && <p role="alert" className="text-sm font-medium text-rose-600">{error}</p>}
          </DialogBody>
          <DialogFooter className={cn(FOOTER_BAR, "sm:justify-end")}>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy || !options.department}>{busy ? "Sending…" : "Send request"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
