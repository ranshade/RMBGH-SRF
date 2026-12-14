import React from "react";
import { Package } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormAlert, FormField } from "@/components/FormField";
import { ASSET_CATEGORIES, ASSET_STATUSES } from "@/lib/inventory";
import { todayISO } from "@/lib/borrow";
import { useSubmit } from "@/lib/useSubmit";
import { hasLetter, integerBetween, maxLength, minLength, normalizeSpaces, oneOf, pattern, required, useForm } from "@/lib/validation";

const notFuture = (label) => (v) => (v && v > todayISO() ? `${label} cannot be in the future.` : undefined);

/** Super Admin: add (asset = null) or edit an IT Department asset. onSave(payload, asset) must throw on failure. */
export function InventoryAssetDialog({ asset, onClose, onSave }) {
  const { busy, serverError, run } = useSubmit(onClose);
  const editing = !!asset;
  const form = useForm({
    name: asset?.name || "", category: asset?.category || "", brand_model: asset?.brand_model || "", serial_no: asset?.serial_no || "",
    asset_tag: asset?.asset_tag || "", quantity: String(asset?.quantity ?? 1), status: asset?.status || "In use",
    location: asset?.location || "", assigned_to: asset?.assigned_to || "", date_acquired: asset?.date_acquired || "", remarks: asset?.remarks || "",
  }, () => ({
    name: [required("Name"), minLength("Name", 2), maxLength("Name", 120), hasLetter("Name")],
    category: [required("Category"), minLength("Category", 2), maxLength("Category", 60)],
    brand_model: [maxLength("Brand / model", 120)],
    serial_no: [maxLength("Serial no.", 80)],
    asset_tag: [maxLength("Asset tag", 60), pattern(/^[A-Za-z0-9._\- ]+$/, "Asset tag may only contain letters, numbers, spaces, periods, underscores, or hyphens.")],
    quantity: [required("Quantity"), integerBetween("Quantity", 1, 10000)],
    status: [oneOf("status", ASSET_STATUSES)],
    location: [maxLength("Location", 120)],
    assigned_to: [maxLength("Assigned to", 120)],
    date_acquired: [notFuture("Date acquired")],
    remarks: [maxLength("Remarks", 1000)],
  }));
  const clean = (s) => normalizeSpaces(s) || null;
  const submit = form.handleSubmit((v) => run(() => onSave({
    name: normalizeSpaces(v.name), category: normalizeSpaces(v.category), brand_model: clean(v.brand_model), serial_no: clean(v.serial_no), asset_tag: clean(v.asset_tag),
    quantity: Number(v.quantity), status: v.status, location: clean(v.location), assigned_to: clean(v.assigned_to),
    date_acquired: v.date_acquired || null, remarks: v.remarks.trim() || null,
  }, asset)));
  const optional = <span className="font-normal text-slate-400">(optional)</span>;

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent aria-describedby="asset-desc" className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <form onSubmit={submit} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Package size={18} className="text-brand" /> {editing ? "Edit asset" : "Add asset"}</DialogTitle>
            <DialogDescription id="asset-desc">{editing ? "Update the details of this IT Department asset." : "Record an asset held by the IT Department."}</DialogDescription>
          </DialogHeader>
          <FormField id="name" label="Name" required error={form.shown("name")}><Input {...form.bind("name")} autoFocus maxLength={120} placeholder="e.g. Dell Latitude 5420" /></FormField>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="category" label="Category" required error={form.shown("category")}>
              <Input {...form.bind("category")} list="asset-categories" maxLength={60} placeholder="e.g. Laptop" />
              <datalist id="asset-categories">{ASSET_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
            </FormField>
            <FormField id="brand_model" label={<>Brand / model {optional}</>} error={form.shown("brand_model")}><Input {...form.bind("brand_model")} maxLength={120} placeholder="e.g. Dell / Latitude 5420" /></FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="serial_no" label={<>Serial no. {optional}</>} error={form.shown("serial_no")}><Input {...form.bind("serial_no")} maxLength={80} /></FormField>
            <FormField id="asset_tag" label={<>Asset tag {optional}</>} error={form.shown("asset_tag")}><Input {...form.bind("asset_tag")} maxLength={60} placeholder="e.g. IT-LT-001" /></FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="quantity" label="Quantity" required error={form.shown("quantity")}><Input {...form.bind("quantity")} type="number" inputMode="numeric" min={1} max={10000} /></FormField>
            <FormField id="status" label="Status" required error={form.shown("status")}>
              <Select {...form.bindSelect("status")}>
                <SelectTrigger {...form.triggerProps("status")}><SelectValue /></SelectTrigger>
                <SelectContent>{ASSET_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </FormField>
            <FormField id="date_acquired" label={<>Date acquired {optional}</>} error={form.shown("date_acquired")}><Input {...form.bind("date_acquired")} type="date" max={todayISO()} /></FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="location" label={<>Location {optional}</>} error={form.shown("location")}><Input {...form.bind("location")} maxLength={120} placeholder="e.g. IT storage room" /></FormField>
            <FormField id="assigned_to" label={<>Assigned to / held by {optional}</>} error={form.shown("assigned_to")}><Input {...form.bind("assigned_to")} maxLength={120} placeholder="e.g. IT staff name" /></FormField>
          </div>
          <FormField id="remarks" label={<>Remarks {optional}</>} error={form.shown("remarks")} hint={`${form.values.remarks.length}/1000`}>
            <Textarea {...form.bind("remarks")} rows={3} maxLength={1000} className="resize-none" placeholder="Condition, accessories, warranty, notes…" />
          </FormField>
          <FormAlert>{serverError}</FormAlert>
          <DialogFooter>
            <Button variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : editing ? "Save changes" : "Add asset"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
