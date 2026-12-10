import React from "react";
import { Boxes } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert, FormField } from "@/components/FormField";
import { ITEM_CATEGORIES } from "@/lib/borrow";
import { useSubmit } from "@/lib/useSubmit";
import { hasLetter, integerBetween, maxLength, minLength, normalizeSpaces, pattern, required, useForm } from "@/lib/validation";

/** IT staff: add (item = null) or edit a borrowable item. onSave(payload, item) must throw on failure. */
export function BorrowItemDialog({ item, onClose, onSave }) {
  const { busy, serverError, run } = useSubmit(onClose);
  const editing = !!item;
  const reserved = item?.committed || 0;
  const form = useForm({
    name: item?.name || "", category: item?.category || "", asset_tag: item?.asset_tag || "", quantity: String(item?.quantity ?? 1), description: item?.description || "", is_active: item?.is_active === false ? "inactive" : "active",
  }, () => ({
    name: [required("Name"), minLength("Name", 2), maxLength("Name", 120), hasLetter("Name")],
    category: [required("Category"), minLength("Category", 2), maxLength("Category", 60)],
    asset_tag: [maxLength("Asset tag", 60), pattern(/^[A-Za-z0-9._\- ]+$/, "Asset tag may only contain letters, numbers, spaces, periods, underscores, or hyphens.")],
    quantity: [required("Quantity"), integerBetween("Quantity", Math.max(1, reserved), 1000, undefined)],
    description: [maxLength("Description", 500)],
  }));
  const submit = form.handleSubmit((v) => run(() => onSave({
    name: normalizeSpaces(v.name), category: normalizeSpaces(v.category), asset_tag: normalizeSpaces(v.asset_tag) || null,
    quantity: Number(v.quantity), description: v.description.trim() || null, is_active: v.is_active === "active",
  }, item)));

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="item-desc" className="max-w-xl">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Boxes size={18} className="text-brand" /> {editing ? "Edit item" : "Add borrowable item"}</DialogTitle>
            <DialogDescription id="item-desc">{editing ? "Update the details shown to employees." : "Items you add here appear in the employee Borrow Equipment catalog."}</DialogDescription>
          </DialogHeader>
          <FormField id="name" label="Name" required error={form.shown("name")}><Input {...form.bind("name")} autoFocus maxLength={120} placeholder="e.g. Dell Latitude 5420" /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="category" label="Category" required error={form.shown("category")}>
              <Input {...form.bind("category")} list="borrow-categories" maxLength={60} placeholder="e.g. Laptop" />
              <datalist id="borrow-categories">{ITEM_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
            </FormField>
            <FormField id="asset_tag" label={<>Asset tag <span className="font-normal text-slate-400">(optional)</span></>} error={form.shown("asset_tag")}><Input {...form.bind("asset_tag")} maxLength={60} placeholder="e.g. LT-001" /></FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="quantity" label="Total quantity" required error={form.shown("quantity")} hint={reserved ? `${reserved} unit(s) are reserved or borrowed right now.` : "Units you own and can lend."}><Input {...form.bind("quantity")} type="number" inputMode="numeric" min={Math.max(1, reserved)} max={1000} /></FormField>
            <FormField id="is_active" label="Status" required hint="Inactive items are hidden from employees.">
              <Select {...form.bindSelect("is_active")}>
                <SelectTrigger {...form.triggerProps("is_active")}><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="active">Active</SelectItem><SelectItem value="inactive">Inactive</SelectItem></SelectContent>
              </Select>
            </FormField>
          </div>
          <FormField id="description" label={<>Description <span className="font-normal text-slate-400">(optional)</span></>} error={form.shown("description")} hint={`${form.values.description.length}/500`}>
            <Textarea {...form.bind("description")} rows={3} maxLength={500} className="resize-none" placeholder="Specs, accessories included, handling notes…" />
          </FormField>
          <FormAlert>{serverError}</FormAlert>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add item"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
