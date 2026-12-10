import React from "react";
import { Package } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert, FormField } from "@/components/FormField";
import { MAX_LOAN_DAYS, addDaysISO, todayISO } from "@/lib/borrow";
import { useSubmit } from "@/lib/useSubmit";
import { dayOnOrAfter, integerBetween, maxLength, minLength, required, useForm } from "@/lib/validation";

/** Employee: ask to borrow equipment. items = catalog entries { id, name, category, available, ... } */
export function BorrowRequestDialog({ items, initialItemId, onClose, onSubmit }) {
  const { busy, serverError, run } = useSubmit(onClose);
  const today = todayISO();
  const form = useForm({
    borrow_item_id: initialItemId ? String(initialItemId) : "", quantity: "1", date_needed: today, expected_return_date: addDaysISO(today, 1), purpose: "",
  }, (v) => {
    const item = items.find((i) => String(i.id) === v.borrow_item_id);
    const max = item ? item.available : 100;
    return {
      borrow_item_id: [required("Equipment")],
      quantity: [required("Quantity"), integerBetween("Quantity", 1, Math.max(1, max), item && max < 1 ? "No units are available right now." : `Only ${max} available right now.`)],
      date_needed: [required("Date needed"), dayOnOrAfter("Date needed", today, "The date needed cannot be in the past.")],
      expected_return_date: [required("Return date"), dayOnOrAfter("Return date", (all) => all.date_needed || today, "The return date must be on or after the date needed.", MAX_LOAN_DAYS, `Items can be borrowed for up to ${MAX_LOAN_DAYS} days at a time.`)],
      purpose: [required("Purpose"), minLength("Purpose", 5), maxLength("Purpose", 1000)],
    };
  });
  const picked = items.find((i) => String(i.id) === form.values.borrow_item_id);
  const submit = form.handleSubmit((v) => run(() => onSubmit({ borrow_item_id: Number(v.borrow_item_id), quantity: Number(v.quantity), date_needed: v.date_needed, expected_return_date: v.expected_return_date, purpose: v.purpose.trim() })));

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="borrow-desc" className="max-w-xl">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Package size={18} className="text-brand" /> Borrow equipment</DialogTitle>
            <DialogDescription id="borrow-desc">IT will review your request. Fields marked <span className="text-rose-500">*</span> are required.</DialogDescription>
          </DialogHeader>
          <FormField id="borrow_item_id" label="Equipment" required error={form.shown("borrow_item_id")} hint={picked ? `${picked.available} of ${picked.quantity} available${picked.asset_tag ? ` · Tag ${picked.asset_tag}` : ""}` : undefined}>
            <Select {...form.bindSelect("borrow_item_id")}>
              <SelectTrigger {...form.triggerProps("borrow_item_id")}><SelectValue placeholder="Select equipment" /></SelectTrigger>
              <SelectContent>{items.map((i) => <SelectItem key={i.id} value={String(i.id)} disabled={i.available < 1}>{i.name} · {i.category}{i.available < 1 ? " (unavailable)" : ""}</SelectItem>)}</SelectContent>
            </Select>
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="quantity" label="Quantity" required error={form.shown("quantity")}><Input {...form.bind("quantity")} type="number" inputMode="numeric" min={1} max={picked?.available || undefined} /></FormField>
            <FormField id="date_needed" label="Date needed" required error={form.shown("date_needed")}><Input {...form.bind("date_needed")} type="date" min={today} /></FormField>
            <FormField id="expected_return_date" label="Return by" required error={form.shown("expected_return_date")}><Input {...form.bind("expected_return_date")} type="date" min={form.values.date_needed || today} /></FormField>
          </div>
          <FormField id="purpose" label="Purpose" required error={form.shown("purpose")} hint={`Where and why you need it. ${form.values.purpose.length}/1000`}>
            <Textarea {...form.bind("purpose")} rows={3} maxLength={1000} className="resize-none" placeholder="e.g. Offsite training for the pharmacy team" />
          </FormField>
          <FormAlert>{serverError}</FormAlert>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit request"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
